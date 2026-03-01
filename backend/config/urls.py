from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('api/auth/', include('apps.accounts.urls')),
    path('api/game/', include('apps.game.urls')),
    path('api/admin-panel/', include('apps.admin_panel.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

handler404 = 'utils.error_handlers.handler404'
handler500 = 'utils.error_handlers.handler500'
