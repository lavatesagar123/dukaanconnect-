from django.urls import path
from .views import OrderDetailView, OrderListView, PaymentsSummaryView

urlpatterns = [
    path('payments/', PaymentsSummaryView.as_view(), name='payments-summary'),
    path('', OrderListView.as_view(), name='order-list'),
    path('<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
]
