from django.contrib.auth.models import BaseUserManager


class AccountManager(BaseUserManager):
    def create_user(self, account_id, password=None, **extra_fields):
        if not account_id:
            raise ValueError('Account ID is required')
        user = self.model(account_id=account_id, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, account_id, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)
        return self.create_user(account_id, password, **extra_fields)

    def active_accounts(self):
        return self.get_queryset().filter(is_active=True)
