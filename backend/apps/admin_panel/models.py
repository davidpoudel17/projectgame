import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone


class AdminAccount(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = models.CharField(max_length=64, unique=True)
    password_hash = models.CharField(max_length=256)
    is_active = models.BooleanField(default=True)
    is_superadmin = models.BooleanField(default=False)
    created_at = models.DateTimeField(default=timezone.now)
    last_login = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'admin_accounts'

    def __str__(self):
        return f"Admin({self.username})"


class AdminActionLog(models.Model):
    id = models.BigAutoField(primary_key=True)
    admin_username = models.CharField(max_length=64, db_index=True)
    action = models.CharField(max_length=128, db_index=True)
    target_account_id = models.CharField(max_length=16, blank=True, db_index=True)
    detail = models.JSONField(default=dict)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = 'admin_action_logs'
        indexes = [
            models.Index(fields=['admin_username', 'created_at']),
            models.Index(fields=['target_account_id']),
        ]
        ordering = ['-created_at']

    def __str__(self):
        return f"AdminAction({self.admin_username} - {self.action})"
