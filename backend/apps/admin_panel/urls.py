from django.urls import path
from .views import (
    AdminLoginView, AdminLogoutView, AdminDashboardView,
    AdminUserListView, AdminCreateUserView, AdminUserDetailView,
    AdminModifyCoinsView, AdminToggleAccountView, AdminResetPasswordView,
    AdminActivityLogView, AdminTransactionView, AdminActionLogView,
)

urlpatterns = [
    path('login/', AdminLoginView.as_view(), name='admin-login'),
    path('logout/', AdminLogoutView.as_view(), name='admin-logout'),
    path('dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
    path('users/', AdminUserListView.as_view(), name='admin-users'),
    path('users/create/', AdminCreateUserView.as_view(), name='admin-create-user'),
    path('users/<str:account_id>/', AdminUserDetailView.as_view(), name='admin-user-detail'),
    path('users/<str:account_id>/coins/', AdminModifyCoinsView.as_view(), name='admin-modify-coins'),
    path('users/<str:account_id>/toggle/', AdminToggleAccountView.as_view(), name='admin-toggle-account'),
    path('users/<str:account_id>/reset-password/', AdminResetPasswordView.as_view(), name='admin-reset-password'),
    path('logs/activity/', AdminActivityLogView.as_view(), name='admin-activity-logs'),
    path('logs/transactions/', AdminTransactionView.as_view(), name='admin-transactions'),
    path('logs/admin-actions/', AdminActionLogView.as_view(), name='admin-action-logs'),
]
