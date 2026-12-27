from django.urls import path
from .views import (
    AdminAuditLogListView,
    AdminCategoryDetailView,
    AdminCategoryListCreateView,
    AdminChangePasswordView,
    AdminDashboardView,
    AdminLoginView,
    AdminMeView,
    AdminOwnerDetailView,
    AdminOwnerListView,
    AdminSettingsView,
    AdminShopDetailView,
    AdminShopListView,
    AdminSubscriptionDetailView,
    AdminSubscriptionListCreateView,
)

urlpatterns = [
    path('auth/login/', AdminLoginView.as_view(), name='admin-login'),
    path('auth/me/', AdminMeView.as_view(), name='admin-me'),
    path('dashboard/', AdminDashboardView.as_view(), name='admin-dashboard'),
    path('shops/', AdminShopListView.as_view(), name='admin-shops'),
    path('shops/<int:pk>/', AdminShopDetailView.as_view(), name='admin-shop-detail'),
    path('owners/', AdminOwnerListView.as_view(), name='admin-owners'),
    path('owners/<int:pk>/', AdminOwnerDetailView.as_view(), name='admin-owner-detail'),
    path('categories/', AdminCategoryListCreateView.as_view(), name='admin-categories'),
    path('categories/<int:pk>/', AdminCategoryDetailView.as_view(), name='admin-category-detail'),
    path('subscriptions/', AdminSubscriptionListCreateView.as_view(), name='admin-subscriptions'),
    path('subscriptions/<int:pk>/', AdminSubscriptionDetailView.as_view(), name='admin-subscription-detail'),
    path('settings/', AdminSettingsView.as_view(), name='admin-settings'),
    path('settings/change-password/', AdminChangePasswordView.as_view(), name='admin-change-password'),
    path('audit-logs/', AdminAuditLogListView.as_view(), name='admin-audit-logs'),
]
