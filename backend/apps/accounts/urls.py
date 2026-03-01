from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import LoginView, LogoutView, ProfileView, BalanceView, TransactionHistoryView, ActivityLogView

urlpatterns = [
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('balance/', BalanceView.as_view(), name='balance'),
    path('transactions/', TransactionHistoryView.as_view(), name='transactions'),
    path('activity/', ActivityLogView.as_view(), name='activity-log'),
]
