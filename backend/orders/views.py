from django.db.models import Sum
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Order
from .serializers import OrderSerializer


def get_owner_shop(user):
    return user.shops.first()


class OrderListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        shop = get_owner_shop(request.user)
        if not shop:
            return Response([], status=status.HTTP_200_OK)

        qs = Order.objects.prefetch_related('items').filter(shop=shop)
        order_status = request.query_params.get('status', '').strip()
        payment_status = request.query_params.get('payment_status', '').strip()
        if order_status:
            qs = qs.filter(order_status=order_status)
        if payment_status:
            qs = qs.filter(payment_status=payment_status)

        return Response(OrderSerializer(qs, many=True).data)


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self, request, pk):
        shop = get_owner_shop(request.user)
        if not shop:
            return None
        return get_object_or_404(
            Order.objects.prefetch_related('items'), pk=pk, shop=shop
        )

    def get(self, request, pk):
        order = self.get_object(request, pk)
        if not order:
            return Response(
                {'detail': 'Shop not found.'}, status=status.HTTP_404_NOT_FOUND
            )
        return Response(OrderSerializer(order).data)

    def patch(self, request, pk):
        order = self.get_object(request, pk)
        if not order:
            return Response(
                {'detail': 'Shop not found.'}, status=status.HTTP_404_NOT_FOUND
            )
        serializer = OrderSerializer(order, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        serializer.save()
        return Response(OrderSerializer(order).data)


class PaymentsSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        shop = get_owner_shop(request.user)
        if not shop:
            return Response(
                {
                    'total_collected': 0,
                    'pending_payments': 0,
                    'history': [],
                },
                status=status.HTTP_200_OK,
            )

        active_orders = Order.objects.filter(shop=shop).exclude(
            order_status='cancelled'
        )
        total_collected = (
            active_orders.filter(payment_status='paid').aggregate(
                total=Sum('total_amount')
            )['total']
            or 0
        )
        pending_payments = (
            active_orders.filter(payment_status='pending').aggregate(
                total=Sum('total_amount')
            )['total']
            or 0
        )

        history_qs = active_orders.order_by('-created_at')
        payment_filter = request.query_params.get('payment_status', '').strip()
        if payment_filter in ('paid', 'pending'):
            history_qs = history_qs.filter(payment_status=payment_filter)

        history = [
            {
                'id': order.id,
                'order_code': order.order_code,
                'customer_name': order.customer_name,
                'total_amount': order.total_amount,
                'payment_method': order.payment_method,
                'payment_method_display': order.get_payment_method_display(),
                'payment_status': order.payment_status,
                'payment_status_display': order.get_payment_status_display(),
                'created_at': order.created_at,
            }
            for order in history_qs
        ]

        return Response(
            {
                'total_collected': total_collected,
                'pending_payments': pending_payments,
                'history': history,
            },
            status=status.HTTP_200_OK,
        )
