import uuid
import random
import string
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models
from django.utils import timezone
from .managers import AccountManager


def generate_account_id():
    """Generate unique 8-character alphanumeric account ID."""
    chars = string.ascii_uppercase + string.digits
    return ''.join(random.choices(chars, k=8))


class Account(AbstractBaseUser, PermissionsMixin):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    account_id = models.CharField(max_length=16, unique=True, db_index=True)
    display_name = models.CharField(max_length=64, blank=True)
    email = models.EmailField(blank=True, null=True)
    coin_balance = models.BigIntegerField(default=100, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    is_staff = models.BooleanField(default=False)
    is_superuser = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    last_login = models.DateTimeField(null=True, blank=True)
    login_count = models.PositiveIntegerField(default=0)
    total_games_played = models.PositiveIntegerField(default=0)
    total_coins_earned = models.BigIntegerField(default=0)
    total_coins_spent = models.BigIntegerField(default=0)

    USERNAME_FIELD = 'account_id'
    REQUIRED_FIELDS = []

    objects = AccountManager()

    class Meta:
        db_table = 'accounts'
        indexes = [
            models.Index(fields=['account_id']),
            models.Index(fields=['is_active', 'created_at']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"Account({self.account_id})"

    def save(self, *args, **kwargs):
        if not self.account_id:
            self.account_id = generate_account_id()
            while Account.objects.filter(account_id=self.account_id).exists():
                self.account_id = generate_account_id()
        super().save(*args, **kwargs)

    def deduct_coins(self, amount: int) -> bool:
        if self.coin_balance >= amount:
            Account.objects.filter(pk=self.pk, coin_balance__gte=amount).update(
                coin_balance=models.F('coin_balance') - amount,
                total_coins_spent=models.F('total_coins_spent') + amount,
            )
            self.refresh_from_db(fields=['coin_balance'])
            return True
        return False

    def add_coins(self, amount: int):
        Account.objects.filter(pk=self.pk).update(
            coin_balance=models.F('coin_balance') + amount,
            total_coins_earned=models.F('total_coins_earned') + amount,
        )
        self.refresh_from_db(fields=['coin_balance'])


class ActivityLog(models.Model):
    ACTION_CHOICES = [
        ('LOGIN', 'Login'),
        ('LOGOUT', 'Logout'),
        ('GAME_START', 'Game Start'),
        ('GAME_END', 'Game End'),
        ('SHOOT', 'Shoot'),
        ('HIT', 'Hit Target'),
        ('COIN_ADD', 'Coin Added'),
        ('COIN_DEDUCT', 'Coin Deducted'),
        ('PASSWORD_RESET', 'Password Reset'),
        ('ACCOUNT_DISABLED', 'Account Disabled'),
        ('ACCOUNT_ENABLED', 'Account Enabled'),
    ]

    id = models.BigAutoField(primary_key=True)
    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name='activity_logs', db_index=True)
    action = models.CharField(max_length=32, choices=ACTION_CHOICES, db_index=True)
    detail = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'activity_logs'
        indexes = [
            models.Index(fields=['account', 'created_at']),
            models.Index(fields=['action', 'created_at']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.account.account_id} - {self.action} at {self.created_at}"


class CoinTransaction(models.Model):
    TRANSACTION_TYPES = [
        ('SHOOT', 'Shoot Cost'),
        ('HIT', 'Hit Reward'),
        ('ADMIN_ADD', 'Admin Add'),
        ('ADMIN_DEDUCT', 'Admin Deduct'),
        ('GAME_START', 'Game Start'),
        ('REFUND', 'Refund'),
    ]

    id = models.BigAutoField(primary_key=True)
    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name='transactions', db_index=True)
    transaction_type = models.CharField(max_length=32, choices=TRANSACTION_TYPES, db_index=True)
    amount = models.BigIntegerField()
    balance_before = models.BigIntegerField()
    balance_after = models.BigIntegerField()
    reference_id = models.CharField(max_length=64, blank=True, db_index=True)
    note = models.CharField(max_length=256, blank=True)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'coin_transactions'
        indexes = [
            models.Index(fields=['account', 'created_at']),
            models.Index(fields=['transaction_type', 'created_at']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.account.account_id} {self.transaction_type} {self.amount}"
