from rest_framework.permissions import BasePermission
from django.core.cache import cache
from decouple import config


ADMIN_PANEL_SECRET = config('ADMIN_PANEL_SECRET', default='change-me')


class IsAdminPanelAuthenticated(BasePermission):
    """Check if request has valid admin panel JWT."""
    message = 'Admin panel authentication required.'

    def has_permission(self, request, view):
        admin_id = request.session.get('admin_id')
        if admin_id:
            # Check cached admin session
            session_key = f'admin_session:{admin_id}'
            return bool(cache.get(session_key))
        # Also support Bearer token for admin
        auth = request.headers.get('Authorization', '')
        if auth.startswith('AdminBearer '):
            token = auth.split(' ', 1)[1]
            return bool(cache.get(f'admin_token:{token}'))
        return False
