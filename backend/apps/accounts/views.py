import logging
from django.utils import timezone
from django.core.cache import cache
from rest_framework import status, generics
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.exceptions import TokenError
from .serializers import (
    CustomTokenObtainPairSerializer, AccountSerializer,
    AccountProfileSerializer, ActivityLogSerializer, CoinTransactionSerializer
)
from .models import Account, ActivityLog, CoinTransaction

logger = logging.getLogger('apps.accounts')
security_logger = logging.getLogger('security')


class LoginRateThrottle(AnonRateThrottle):
    rate = '5/minute'
    scope = 'login'


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer
    throttle_classes = [LoginRateThrottle]
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        ip = self._get_client_ip(request)
        account_id = request.data.get('account_id', '')

        # Check if IP is temporarily blocked
        block_key = f'login_block:{ip}'
        if cache.get(block_key):
            security_logger.warning(f'Blocked login attempt from {ip} for account {account_id}')
            return Response(
                {'detail': 'Too many failed attempts. Try again in 5 minutes.'},
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        response = super().post(request, *args, **kwargs)

        if response.status_code == 200:
            # Clear failure count on success
            fail_key = f'login_fail:{ip}'
            cache.delete(fail_key)
            # Log activity
            try:
                account = Account.objects.get(account_id=account_id)
                Account.objects.filter(pk=account.pk).update(
                    login_count=account.login_count + 1,
                    last_login=timezone.now()
                )
                ActivityLog.objects.create(
                    account=account,
                    action='LOGIN',
                    detail={'ip': ip},
                    ip_address=ip
                )
            except Account.DoesNotExist:
                pass
            logger.info(f'Successful login: account_id={account_id} ip={ip}')
        else:
            # Track failed attempts
            fail_key = f'login_fail:{ip}'
            fails = cache.get(fail_key, 0) + 1
            cache.set(fail_key, fails, timeout=300)
            if fails >= 10:
                cache.set(block_key, True, timeout=300)
                security_logger.warning(f'IP {ip} blocked after {fails} failed login attempts')
            logger.warning(f'Failed login: account_id={account_id} ip={ip} attempts={fails}')

        return response

    def _get_client_ip(self, request):
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0].strip()
        return request.META.get('REMOTE_ADDR', '')


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh')
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
            ActivityLog.objects.create(
                account=request.user,
                action='LOGOUT',
                detail={},
                ip_address=request.META.get('REMOTE_ADDR')
            )
            return Response({'detail': 'Logged out successfully.'})
        except TokenError:
            return Response({'detail': 'Invalid token.'}, status=status.HTTP_400_BAD_REQUEST)


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = AccountProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class BalanceView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Use cache for frequent balance checks
        cache_key = f'balance:{request.user.id}'
        balance = cache.get(cache_key)
        if balance is None:
            balance = Account.objects.filter(pk=request.user.pk).values_list('coin_balance', flat=True).first()
            cache.set(cache_key, balance, timeout=5)
        return Response({'coin_balance': balance})


class TransactionHistoryView(generics.ListAPIView):
    serializer_class = CoinTransactionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return CoinTransaction.objects.filter(account=self.request.user).order_by('-created_at')[:50]


class ActivityLogView(generics.ListAPIView):
    serializer_class = ActivityLogSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ActivityLog.objects.filter(account=self.request.user).order_by('-created_at')[:50]
