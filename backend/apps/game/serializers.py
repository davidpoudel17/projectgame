from rest_framework import serializers
from .models import GameSession, GameEvent, Leaderboard
from apps.accounts.models import Account


class GameSessionSerializer(serializers.ModelSerializer):
    account_id = serializers.CharField(source='account.account_id', read_only=True)
    net_coins = serializers.ReadOnlyField()

    class Meta:
        model = GameSession
        fields = [
            'id', 'account_id', 'status', 'score', 'shots_fired', 'targets_hit',
            'coins_spent', 'coins_earned', 'net_coins', 'started_at', 'ended_at', 'duration_seconds',
        ]
        read_only_fields = fields


class LeaderboardSerializer(serializers.ModelSerializer):
    account_id = serializers.CharField(source='account.account_id', read_only=True)
    display_name = serializers.CharField(source='account.display_name', read_only=True)

    class Meta:
        model = Leaderboard
        fields = ['account_id', 'display_name', 'score', 'rank', 'period']
        read_only_fields = fields
