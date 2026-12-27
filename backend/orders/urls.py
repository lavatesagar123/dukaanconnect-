from django.urls import path
from .views import (
    OrderDetailView,
    OrderListView,
    PaymentsSummaryView,
    PublicCartItemDetailView,
    PublicCartItemListView,
    PublicCartView,
    PublicCheckoutView,
)

urlpatterns = [
    path('payments/', PaymentsSummaryView.as_view(), name='payments-summary'),
    path('public/<slug:slug>/cart/', PublicCartView.as_view(), name='public-cart'),
    path(
        'public/<slug:slug>/cart/items/',
        PublicCartItemListView.as_view(),
        name='public-cart-items',
    ),
    path(
        'public/<slug:slug>/cart/items/<int:item_id>/',
        PublicCartItemDetailView.as_view(),
        name='public-cart-item-detail',
    ),
    path(
        'public/<slug:slug>/checkout/',
        PublicCheckoutView.as_view(),
        name='public-checkout',
    ),
    path('', OrderListView.as_view(), name='order-list'),
    path('<int:pk>/', OrderDetailView.as_view(), name='order-detail'),
]
