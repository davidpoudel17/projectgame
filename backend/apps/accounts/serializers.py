from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import Account, ActivityLog, CoinTransaction


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = 'account_id'

    def validate(self, attrs):
        data = super().validate(attrs)
        user = self.user
        if not user.is_active:
            raise serializers.ValidationError({'detail': 'Account is disabled.'})
        data['account_id'] = user.account_id
        data['display_name'] = user.display_name
        data['coin_balance'] = user.coin_balance
        data['is_staff'] = user.is_staff
        return data

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['account_id'] = user.account_id
        token['is_staff'] = user.is_staff
        return token


class AccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = [
            'id', 'account_id', 'display_name', 'coin_balance',
            'is_active', 'created_at', 'last_login', 'login_count',
            'total_games_played', 'total_coins_earned', 'total_coins_spent',
        ]
        read_only_fields = [
            'id', 'account_id', 'coin_balance', 'created_at',
            'last_login', 'login_count', 'total_games_played',
            'total_coins_earned', 'total_coins_spent',
        ]


class AccountProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = ['account_id', 'display_name', 'coin_balance', 'total_games_played']
        read_only_fields = ['account_id', 'coin_balance', 'total_games_played']


class ActivityLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = ActivityLog
        fields = ['id', 'action', 'detail', 'ip_address', 'created_at']
        read_only_fields = fields


class CoinTransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = CoinTransaction
        fields = ['id', 'transaction_type', 'amount', 'balance_before', 'balance_after', 'note', 'created_at']
        read_only_fields = fields
