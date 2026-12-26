from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    DashboardSummaryView,
    LoginView,
    MeView,
    RegisterView,
    ShopSettingsView,
)

urlpatterns = [
    path('login/', LoginView.as_view(), name='auth-login'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('dashboard/', DashboardSummaryView.as_view(), name='auth-dashboard'),
    path('settings/', ShopSettingsView.as_view(), name='auth-settings'),
    path('change-password/', ChangePasswordView.as_view(), name='auth-change-password'),
    path('refresh/', TokenRefreshView.as_view(), name='auth-refresh'),
    path('register/', RegisterView.as_view(), name='auth-register'),
]
