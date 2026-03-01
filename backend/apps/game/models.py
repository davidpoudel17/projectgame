import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone


class GameSession(models.Model):
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('ENDED', 'Ended'),
        ('EXPIRED', 'Expired'),
        ('TERMINATED', 'Terminated'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    account = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='game_sessions',
        db_index=True
    )
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default='ACTIVE', db_index=True)
    score = models.PositiveIntegerField(default=0)
    shots_fired = models.PositiveIntegerField(default=0)
    targets_hit = models.PositiveIntegerField(default=0)
    coins_spent = models.BigIntegerField(default=0)
    coins_earned = models.BigIntegerField(default=0)
    started_at = models.DateTimeField(default=timezone.now, db_index=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    duration_seconds = models.PositiveIntegerField(default=0)
    # Anti-cheat tracking
    server_seed = models.CharField(max_length=64, blank=True)
    client_hash = models.CharField(max_length=128, blank=True)
    suspicious = models.BooleanField(default=False, db_index=True)
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'game_sessions'
        indexes = [
            models.Index(fields=['account', 'status']),
            models.Index(fields=['started_at']),
            models.Index(fields=['suspicious']),
        ]
        ordering = ['-started_at']

    def __str__(self):
        return f"Session({self.id}) - {self.account.account_id} - {self.status}"

    @property
    def net_coins(self):
        return self.coins_earned - self.coins_spent

    def end_session(self):
        self.status = 'ENDED'
        self.ended_at = timezone.now()
        self.duration_seconds = int((self.ended_at - self.started_at).total_seconds())
        self.save(update_fields=['status', 'ended_at', 'duration_seconds'])


class GameEvent(models.Model):
    EVENT_TYPES = [
        ('SHOOT', 'Shoot'),
        ('HIT', 'Hit Target'),
        ('MISS', 'Miss'),
        ('GAME_START', 'Game Start'),
        ('GAME_END', 'Game End'),
        ('CHEAT_DETECTED', 'Cheat Detected'),
    ]

    id = models.BigAutoField(primary_key=True)
    session = models.ForeignKey(GameSession, on_delete=models.CASCADE, related_name='events', db_index=True)
    event_type = models.CharField(max_length=32, choices=EVENT_TYPES, db_index=True)
    payload = models.JSONField(default=dict)
    server_timestamp = models.DateTimeField(default=timezone.now, db_index=True)
    client_timestamp = models.BigIntegerField(default=0)
    sequence_number = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = 'game_events'
        indexes = [
            models.Index(fields=['session', 'event_type']),
            models.Index(fields=['server_timestamp']),
        ]
        ordering = ['sequence_number']

    def __str__(self):
        return f"Event({self.event_type}) in {self.session_id}"


class Leaderboard(models.Model):
    id = models.BigAutoField(primary_key=True)
    account = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='leaderboard_entries',
        db_index=True
    )
    period = models.CharField(max_length=16, choices=[('DAILY', 'Daily'), ('WEEKLY', 'Weekly'), ('ALL_TIME', 'All Time')], db_index=True)
    score = models.BigIntegerField(default=0, db_index=True)
    rank = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'leaderboard'
        unique_together = [('account', 'period')]
        indexes = [
            models.Index(fields=['period', 'score']),
        ]
        ordering = ['-score']
