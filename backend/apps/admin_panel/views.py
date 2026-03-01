import logging
import secrets
import string
from django.contrib.auth.hashers import make_password, check_password
from django.core.cache import cache
from django.db import transaction
from django.db.models import Q
from django.utils import timezone
from rest_framework import status, generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny

from apps.accounts.models import Account, ActivityLog, CoinTransaction
from .models import AdminAccount, AdminActionLog
from .permissions import IsAdminPanelAuthenticated
from .serializers import (
    AdminLoginSerializer, AdminUserListSerializer, CreateUserSerializer,
    ModifyCoinSerializer, ResetPasswordSerializer, AdminActionLogSerializer,
    AdminActivityLogSerializer, AdminTransactionSerializer,
)

logger = logging.getLogger('apps.admin_panel')
ADMIN_SESSION_TIMEOUT = 3600 * 8  # 8 hours


def get_admin_ip(request):
    x_fwd = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_fwd:
        return x_fwd.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR', '')


def log_admin_action(admin_username, action, ip, target='', detail=None):
    AdminActionLog.objects.create(
        admin_username=admin_username,
        action=action,
        target_account_id=target,
        detail=detail or {},
        ip_address=ip,
    )


def generate_password(length=12):
    chars = string.ascii_letters + string.digits + '!@#$%^&*'
    return ''.join(secrets.choice(chars) for _ in range(length))


class AdminLoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        ip = get_admin_ip(request)
        serializer = AdminLoginSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        username = serializer.validated_data['username']
        password = serializer.validated_data['password']

        # Rate limit admin login
        block_key = f'admin_login_block:{ip}'
        if cache.get(block_key):
            return Response({'detail': 'Too many attempts.'}, status=status.HTTP_429_TOO_MANY_REQUESTS)

        fail_key = f'admin_login_fail:{ip}'
        fails = cache.get(fail_key, 0)

        try:
            admin = AdminAccount.objects.get(username=username, is_active=True)
            if check_password(password, admin.password_hash):
                cache.delete(fail_key)
                token = secrets.token_hex(32)
                cache.set(f'admin_token:{token}', str(admin.id), timeout=ADMIN_SESSION_TIMEOUT)
                AdminAccount.objects.filter(pk=admin.pk).update(last_login=timezone.now())
                log_admin_action(username, 'ADMIN_LOGIN', ip)
                logger.info(f'Admin login success: {username} from {ip}')
                return Response({'token': token, 'username': username, 'is_superadmin': admin.is_superadmin})
            else:
                fails += 1
                cache.set(fail_key, fails, timeout=300)
                if fails >= 5:
                    cache.set(block_key, True, timeout=300)
                logger.warning(f'Admin login failed: {username} from {ip}')
                return Response({'detail': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)
        except AdminAccount.DoesNotExist:
            fails += 1
            cache.set(fail_key, fails, timeout=300)
            return Response({'detail': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)


class AdminLogoutView(APIView):
    permission_classes = [IsAdminPanelAuthenticated]

    def post(self, request):
        auth = request.headers.get('Authorization', '')
        if auth.startswith('AdminBearer '):
            token = auth.split(' ', 1)[1]
            cache.delete(f'admin_token:{token}')
        return Response({'detail': 'Logged out.'})


class AdminDashboardView(APIView):
    permission_classes = [IsAdminPanelAuthenticated]

    def get(self, request):
        total_users = Account.objects.count()
        active_users = Account.objects.filter(is_active=True).count()
        total_coins = Account.objects.aggregate(total=sum(0))
        from django.db.models import Sum
        total_coins = Account.objects.aggregate(total=Sum('coin_balance'))['total'] or 0
        recent_logins = ActivityLog.objects.filter(action='LOGIN').count()
        return Response({
            'total_users': total_users,
            'active_users': active_users,
            'inactive_users': total_users - active_users,
            'total_coins_in_circulation': total_coins,
            'total_logins_ever': recent_logins,
        })


class AdminUserListView(generics.ListAPIView):
    serializer_class = AdminUserListSerializer
    permission_classes = [IsAdminPanelAuthenticated]

    def get_queryset(self):
        qs = Account.objects.all()
        search = self.request.query_params.get('search', '')
        if search:
            qs = qs.filter(Q(account_id__icontains=search) | Q(display_name__icontains=search))
        is_active = self.request.query_params.get('is_active')
        if is_active is not None:
            qs = qs.filter(is_active=is_active.lower() == 'true')
        return qs.order_by('-created_at')


class AdminCreateUserView(APIView):
    permission_classes = [IsAdminPanelAuthenticated]

    def post(self, request):
        serializer = CreateUserSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        password = generate_password()

        with transaction.atomic():
            account = Account.objects.create(
                display_name=data.get('display_name', ''),
                email=data.get('email', '') or None,
                coin_balance=data.get('initial_coins', 100),
            )
            account.set_password(password)
            account.save()

        admin_username = self._get_admin_username(request)
        ip = get_admin_ip(request)
        log_admin_action(admin_username, 'CREATE_USER', ip, target=account.account_id, detail={'initial_coins': account.coin_balance})
        logger.info(f'Admin {admin_username} created account {account.account_id}')

        return Response({
            'account_id': account.account_id,
            'password': password,
            'coin_balance': account.coin_balance,
        }, status=status.HTTP_201_CREATED)

    def _get_admin_username(self, request):
        auth = request.headers.get('Authorization', '')
        if auth.startswith('AdminBearer '):
            token = auth.split(' ', 1)[1]
            admin_id = cache.get(f'admin_token:{token}')
            if admin_id:
                try:
                    return AdminAccount.objects.get(id=admin_id).username
                except AdminAccount.DoesNotExist:
                    pass
        return 'unknown'


class AdminUserDetailView(APIView):
    permission_classes = [IsAdminPanelAuthenticated]

    def get(self, request, account_id):
        try:
            account = Account.objects.get(account_id=account_id)
            serializer = AdminUserListSerializer(account)
            return Response(serializer.data)
        except Account.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)


class AdminModifyCoinsView(APIView):
    permission_classes = [IsAdminPanelAuthenticated]

    def post(self, request, account_id):
        try:
            account = Account.objects.get(account_id=account_id)
        except Account.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = ModifyCoinSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        amount = serializer.validated_data['amount']
        note = serializer.validated_data.get('note', '')

        with transaction.atomic():
            balance_before = account.coin_balance
            if amount > 0:
                account.add_coins(amount)
                tx_type = 'ADMIN_ADD'
            else:
                if account.coin_balance + amount < 0:
                    return Response({'detail': 'Insufficient balance for deduction.'}, status=status.HTTP_400_BAD_REQUEST)
                from django.db import models as db_models
                Account.objects.filter(pk=account.pk).update(
                    coin_balance=db_models.F('coin_balance') + amount
                )
                account.refresh_from_db(fields=['coin_balance'])
                tx_type = 'ADMIN_DEDUCT'

            CoinTransaction.objects.create(
                account=account,
                transaction_type=tx_type,
                amount=amount,
                balance_before=balance_before,
                balance_after=account.coin_balance,
                note=note,
            )

        admin_username = self._get_admin_username(request)
        ip = get_admin_ip(request)
        log_admin_action(admin_username, f'MODIFY_COINS_{amount:+}', ip, target=account_id, detail={'amount': amount, 'note': note})

        return Response({'account_id': account_id, 'new_balance': account.coin_balance})

    def _get_admin_username(self, request):
        auth = request.headers.get('Authorization', '')
        if auth.startswith('AdminBearer '):
            token = auth.split(' ', 1)[1]
            admin_id = cache.get(f'admin_token:{token}')
            if admin_id:
                try:
                    return AdminAccount.objects.get(id=admin_id).username
                except AdminAccount.DoesNotExist:
                    pass
        return 'unknown'


class AdminToggleAccountView(APIView):
    permission_classes = [IsAdminPanelAuthenticated]

    def post(self, request, account_id):
        try:
            account = Account.objects.get(account_id=account_id)
        except Account.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        account.is_active = not account.is_active
        account.save(update_fields=['is_active'])

        action = 'ACCOUNT_ENABLED' if account.is_active else 'ACCOUNT_DISABLED'
        ip = get_admin_ip(request)
        admin_username = self._get_admin_username(request)
        log_admin_action(admin_username, action, ip, target=account_id)
        ActivityLog.objects.create(account=account, action=action, ip_address=ip)

        return Response({'account_id': account_id, 'is_active': account.is_active})

    def _get_admin_username(self, request):
        auth = request.headers.get('Authorization', '')
        if auth.startswith('AdminBearer '):
            token = auth.split(' ', 1)[1]
            admin_id = cache.get(f'admin_token:{token}')
            if admin_id:
                try:
                    return AdminAccount.objects.get(id=admin_id).username
                except AdminAccount.DoesNotExist:
                    pass
        return 'unknown'


class AdminResetPasswordView(APIView):
    permission_classes = [IsAdminPanelAuthenticated]

    def post(self, request, account_id):
        try:
            account = Account.objects.get(account_id=account_id)
        except Account.DoesNotExist:
            return Response({'detail': 'Not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = ResetPasswordSerializer(data=request.data)
        new_password = None
        if serializer.is_valid():
            new_password = serializer.validated_data['new_password']
        else:
            # Auto-generate password
            new_password = generate_password()

        account.set_password(new_password)
        account.save(update_fields=['password'])

        ip = get_admin_ip(request)
        admin_username = self._get_admin_username(request)
        log_admin_action(admin_username, 'RESET_PASSWORD', ip, target=account_id)
        ActivityLog.objects.create(account=account, action='PASSWORD_RESET', ip_address=ip)

        return Response({'account_id': account_id, 'new_password': new_password})

    def _get_admin_username(self, request):
        auth = request.headers.get('Authorization', '')
        if auth.startswith('AdminBearer '):
            token = auth.split(' ', 1)[1]
            admin_id = cache.get(f'admin_token:{token}')
            if admin_id:
                try:
                    return AdminAccount.objects.get(id=admin_id).username
                except AdminAccount.DoesNotExist:
                    pass
        return 'unknown'


class AdminActivityLogView(generics.ListAPIView):
    serializer_class = AdminActivityLogSerializer
    permission_classes = [IsAdminPanelAuthenticated]

    def get_queryset(self):
        qs = ActivityLog.objects.select_related('account').all()
        account_id = self.request.query_params.get('account_id')
        if account_id:
            qs = qs.filter(account__account_id=account_id)
        action = self.request.query_params.get('action')
        if action:
            qs = qs.filter(action=action)
        return qs.order_by('-created_at')


class AdminTransactionView(generics.ListAPIView):
    serializer_class = AdminTransactionSerializer
    permission_classes = [IsAdminPanelAuthenticated]

    def get_queryset(self):
        qs = CoinTransaction.objects.select_related('account').all()
        account_id = self.request.query_params.get('account_id')
        if account_id:
            qs = qs.filter(account__account_id=account_id)
        return qs.order_by('-created_at')


class AdminActionLogView(generics.ListAPIView):
    serializer_class = AdminActionLogSerializer
    permission_classes = [IsAdminPanelAuthenticated]

    def get_queryset(self):
        return AdminActionLog.objects.all().order_by('-created_at')
