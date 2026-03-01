from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.core.cache import cache
from .models import GameSession, Leaderboard
from .serializers import GameSessionSerializer, LeaderboardSerializer


class GameSessionHistoryView(generics.ListAPIView):
    serializer_class = GameSessionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return GameSession.objects.filter(
            account=self.request.user
        ).exclude(status='ACTIVE').order_by('-started_at')[:20]


class LeaderboardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        period = request.query_params.get('period', 'ALL_TIME')
        if period not in ['DAILY', 'WEEKLY', 'ALL_TIME']:
            period = 'ALL_TIME'

        cache_key = f'leaderboard:{period}'
        data = cache.get(cache_key)
        if not data:
            entries = Leaderboard.objects.filter(period=period).select_related('account').order_by('-score')[:50]
            serializer = LeaderboardSerializer(entries, many=True)
            data = serializer.data
            cache.set(cache_key, data, timeout=60)

        return Response({'period': period, 'entries': data})
