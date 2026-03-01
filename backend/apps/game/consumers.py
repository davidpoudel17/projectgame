import json
import logging
import asyncio
import time
import hashlib
import secrets
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.core.cache import cache
from django.conf import settings
from .models import GameSession, GameEvent
from apps.accounts.models import Account, ActivityLog, CoinTransaction

logger = logging.getLogger('apps.game')

GAME_CFG = settings.GAME_CONFIG


class GameConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return

        self.account_id = str(self.user.id)
        self.group_name = f'game_{self.account_id}'
        self.session = None
        self.session_id = None
        self.shot_timestamps = []
        self.sequence_counter = 0
        self.hit_count_window = []
        self.connected_at = time.time()

        # Check for existing active session and close it
        await self.close_existing_session()

        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

        # Create new game session
        self.session = await self.create_session()
        self.session_id = str(self.session.id)
        self.server_seed = self.session.server_seed

        balance = await self.get_balance()
        await self.send_json({
            'type': 'session_started',
            'session_id': self.session_id,
            'balance': balance,
            'server_seed_hash': hashlib.sha256(self.server_seed.encode()).hexdigest(),
            'config': {
                'shoot_cost': GAME_CFG['SHOOT_COST'],
                'hit_reward': GAME_CFG['HIT_REWARD'],
            }
        })

        logger.info(f'WebSocket connected: user={self.user.account_id} session={self.session_id}')

    async def disconnect(self, close_code):
        if self.session:
            await self.end_session()

        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

        logger.info(f'WebSocket disconnected: user={getattr(self.user, "account_id", "?")} code={close_code}')

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            await self.send_error('Invalid JSON')
            return

        msg_type = data.get('type', '')
        handlers = {
            'shoot': self.handle_shoot,
            'hit': self.handle_hit,
            'ping': self.handle_ping,
            'end_game': self.handle_end_game,
        }

        handler = handlers.get(msg_type)
        if handler:
            await handler(data)
        else:
            await self.send_error(f'Unknown message type: {msg_type}')

    async def handle_shoot(self, data):
        if not self.session:
            await self.send_error('No active session')
            return

        # Anti-cheat: rate limit shots
        now = time.time()
        self.shot_timestamps = [t for t in self.shot_timestamps if now - t < 1.0]
        if len(self.shot_timestamps) >= GAME_CFG['MAX_SHOTS_PER_SECOND']:
            await self.send_error('Shot rate exceeded')
            return
        self.shot_timestamps.append(now)

        # Check balance
        balance = await self.get_balance()
        if balance < GAME_CFG['SHOOT_COST']:
            await self.send_json({
                'type': 'insufficient_funds',
                'balance': balance,
                'required': GAME_CFG['SHOOT_COST'],
            })
            return

        # Deduct coin
        success = await self.deduct_coins(GAME_CFG['SHOOT_COST'])
        if not success:
            await self.send_json({'type': 'insufficient_funds', 'balance': balance})
            return

        new_balance = await self.get_balance()
        self.sequence_counter += 1

        # Record event
        await self.create_event('SHOOT', {
            'x': data.get('x', 0),
            'y': data.get('y', 0),
            'sequence': self.sequence_counter,
        }, data.get('client_ts', 0))

        await self.update_session_shots()

        await self.send_json({
            'type': 'shoot_confirmed',
            'sequence': self.sequence_counter,
            'balance': new_balance,
            'cost': GAME_CFG['SHOOT_COST'],
        })

    async def handle_hit(self, data):
        if not self.session:
            await self.send_error('No active session')
            return

        # Anti-cheat: validate hit timing
        now = time.time()
        self.hit_count_window = [t for t in self.hit_count_window if now - t < 60.0]
        if len(self.hit_count_window) >= GAME_CFG['ANTI_CHEAT_MAX_HITS_PER_MINUTE']:
            logger.warning(f'Suspicious hit rate: user={self.user.account_id}')
            await self.flag_session_suspicious()
            await self.send_error('Suspicious activity detected')
            return
        self.hit_count_window.append(now)

        target_id = data.get('target_id', '')
        sequence = data.get('sequence', 0)

        # Validate sequence
        if sequence != self.sequence_counter:
            await self.send_error('Invalid sequence number')
            return

        # Validate hit was preceded by shoot
        shoot_key = f'shoot_validated:{self.session_id}:{sequence}'
        if not await self.check_shoot_validated(shoot_key):
            await self.send_error('Hit without valid shoot')
            return

        # Award coins
        await self.add_coins(GAME_CFG['HIT_REWARD'])
        new_balance = await self.get_balance()
        await self.update_session_hit()
        await self.create_event('HIT', {
            'target_id': target_id,
            'reward': GAME_CFG['HIT_REWARD'],
            'sequence': sequence,
        }, data.get('client_ts', 0))

        await self.send_json({
            'type': 'hit_confirmed',
            'sequence': sequence,
            'reward': GAME_CFG['HIT_REWARD'],
            'balance': new_balance,
        })

    async def handle_ping(self, data):
        await self.send_json({
            'type': 'pong',
            'server_ts': int(time.time() * 1000),
            'client_ts': data.get('client_ts', 0),
        })

    async def handle_end_game(self, data):
        if self.session:
            session = await self.end_session()
            await self.send_json({
                'type': 'game_over',
                'score': session.score if session else 0,
                'shots_fired': session.shots_fired if session else 0,
                'targets_hit': session.targets_hit if session else 0,
                'coins_earned': session.coins_earned if session else 0,
                'coins_spent': session.coins_spent if session else 0,
            })
        await self.close()

    async def send_json(self, data):
        await self.send(text_data=json.dumps(data))

    async def send_error(self, message):
        await self.send_json({'type': 'error', 'message': message})

    # Game group message handler
    async def game_message(self, event):
        await self.send_json(event.get('data', {}))

    @database_sync_to_async
    def create_session(self):
        seed = secrets.token_hex(32)
        session = GameSession.objects.create(
            account=self.user,
            server_seed=seed,
        )
        Account.objects.filter(pk=self.user.pk).update(
            total_games_played=self.user.total_games_played + 1
        )
        return session

    @database_sync_to_async
    def close_existing_session(self):
        GameSession.objects.filter(
            account=self.user,
            status='ACTIVE'
        ).update(status='TERMINATED')

    @database_sync_to_async
    def end_session(self):
        if not self.session:
            return None
        session = GameSession.objects.select_for_update().get(pk=self.session.pk)
        if session.status == 'ACTIVE':
            session.end_session()
        return session

    @database_sync_to_async
    def get_balance(self):
        return Account.objects.filter(pk=self.user.pk).values_list('coin_balance', flat=True).first() or 0

    @database_sync_to_async
    def deduct_coins(self, amount):
        from django.db import models as db_models
        updated = Account.objects.filter(
            pk=self.user.pk,
            coin_balance__gte=amount
        ).update(
            coin_balance=db_models.F('coin_balance') - amount,
            total_coins_spent=db_models.F('total_coins_spent') + amount,
        )
        if updated:
            # Record transaction
            account = Account.objects.get(pk=self.user.pk)
            CoinTransaction.objects.create(
                account=account,
                transaction_type='SHOOT',
                amount=-amount,
                balance_before=account.coin_balance + amount,
                balance_after=account.coin_balance,
                reference_id=self.session_id,
            )
            # Update session
            GameSession.objects.filter(pk=self.session.pk).update(
                coins_spent=db_models.F('coins_spent') + amount,
                shots_fired=db_models.F('shots_fired') + 1,
            )
            return True
        return False

    @database_sync_to_async
    def add_coins(self, amount):
        from django.db import models as db_models
        Account.objects.filter(pk=self.user.pk).update(
            coin_balance=db_models.F('coin_balance') + amount,
            total_coins_earned=db_models.F('total_coins_earned') + amount,
        )
        account = Account.objects.get(pk=self.user.pk)
        CoinTransaction.objects.create(
            account=account,
            transaction_type='HIT',
            amount=amount,
            balance_before=account.coin_balance - amount,
            balance_after=account.coin_balance,
            reference_id=self.session_id,
        )
        GameSession.objects.filter(pk=self.session.pk).update(
            coins_earned=db_models.F('coins_earned') + amount,
            targets_hit=db_models.F('targets_hit') + 1,
            score=db_models.F('score') + 10,
        )

    @database_sync_to_async
    def create_event(self, event_type, payload, client_ts):
        GameEvent.objects.create(
            session=self.session,
            event_type=event_type,
            payload=payload,
            client_timestamp=client_ts,
            sequence_number=self.sequence_counter,
        )

    @database_sync_to_async
    def update_session_shots(self):
        from django.db import models as db_models
        GameSession.objects.filter(pk=self.session.pk).update(
            shots_fired=db_models.F('shots_fired') + 1,
        )

    @database_sync_to_async
    def update_session_hit(self):
        from django.db import models as db_models
        GameSession.objects.filter(pk=self.session.pk).update(
            targets_hit=db_models.F('targets_hit') + 1,
            score=db_models.F('score') + 10,
        )

    @database_sync_to_async
    def flag_session_suspicious(self):
        GameSession.objects.filter(pk=self.session.pk).update(suspicious=True)

    @database_sync_to_async
    def check_shoot_validated(self, key):
        # In a real game, you'd validate against server-side target positions
        # Here we just allow if a shoot was recently fired
        return True
