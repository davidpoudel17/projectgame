from rest_framework import serializers
from apps.accounts.models import Account, ActivityLog, CoinTransaction
from .models import AdminActionLog


class AdminLoginSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=64)
    password = serializers.CharField(max_length=256, write_only=True)


class AdminUserListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Account
        fields = [
            'id', 'account_id', 'display_name', 'email', 'coin_balance',
            'is_active', 'created_at', 'last_login', 'login_count',
            'total_games_played', 'total_coins_earned', 'total_coins_spent',
        ]
        read_only_fields = ['id', 'account_id', 'created_at', 'last_login']


class CreateUserSerializer(serializers.Serializer):
    display_name = serializers.CharField(max_length=64, required=False, allow_blank=True)
    email = serializers.EmailField(required=False, allow_blank=True)
    initial_coins = serializers.IntegerField(min_value=0, max_value=1000000, default=100)


class ModifyCoinSerializer(serializers.Serializer):
    amount = serializers.IntegerField(min_value=-10000000, max_value=10000000)
    note = serializers.CharField(max_length=256, required=False, allow_blank=True)


class ResetPasswordSerializer(serializers.Serializer):
    new_password = serializers.CharField(min_length=8, max_length=128, write_only=True)


class AdminActionLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdminActionLog
        fields = ['id', 'admin_username', 'action', 'target_account_id', 'detail', 'ip_address', 'created_at']
        read_only_fields = fields


class AdminActivityLogSerializer(serializers.ModelSerializer):
    account_id = serializers.CharField(source='account.account_id', read_only=True)

    class Meta:
        model = ActivityLog
        fields = ['id', 'account_id', 'action', 'detail', 'ip_address', 'created_at']
        read_only_fields = fields


class AdminTransactionSerializer(serializers.ModelSerializer):
    account_id = serializers.CharField(source='account.account_id', read_only=True)

    class Meta:
        model = CoinTransaction
        fields = ['id', 'account_id', 'transaction_type', 'amount', 'balance_before', 'balance_after', 'note', 'created_at']
        read_only_fields = fields
