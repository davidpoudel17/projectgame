from django.core.management.base import BaseCommand
from django.contrib.auth.hashers import make_password
from apps.admin_panel.models import AdminAccount


class Command(BaseCommand):
    help = 'Create initial admin panel account'

    def add_arguments(self, parser):
        parser.add_argument('--username', type=str, default='admin')
        parser.add_argument('--password', type=str, required=True)
        parser.add_argument('--superadmin', action='store_true')

    def handle(self, *args, **options):
        username = options['username']
        password = options['password']
        is_super = options['superadmin']

        if AdminAccount.objects.filter(username=username).exists():
            self.stdout.write(self.style.WARNING(f'Admin "{username}" already exists.'))
            return

        AdminAccount.objects.create(
            username=username,
            password_hash=make_password(password),
            is_superadmin=is_super,
        )
        self.stdout.write(self.style.SUCCESS(f'Admin "{username}" created successfully.'))
