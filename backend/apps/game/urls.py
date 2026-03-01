from django.urls import path
from .views import GameSessionHistoryView, LeaderboardView

urlpatterns = [
    path('sessions/', GameSessionHistoryView.as_view(), name='game-sessions'),
    path('leaderboard/', LeaderboardView.as_view(), name='leaderboard'),
]
