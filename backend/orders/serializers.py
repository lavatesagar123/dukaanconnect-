from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ('id', 'product', 'product_name', 'quantity', 'unit_price', 'line_total')


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    order_status_display = serializers.CharField(
        source='get_order_status_display', read_only=True
    )
    payment_status_display = serializers.CharField(
        source='get_payment_status_display', read_only=True
    )
    payment_method_display = serializers.CharField(
        source='get_payment_method_display', read_only=True
    )

    class Meta:
        model = Order
        fields = (
            'id',
            'order_code',
            'customer_name',
            'customer_phone',
            'total_amount',
            'payment_method',
            'payment_method_display',
            'payment_status',
            'payment_status_display',
            'order_status',
            'order_status_display',
            'notes',
            'items',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'order_code',
            'customer_name',
            'customer_phone',
            'total_amount',
            'notes',
            'items',
            'created_at',
            'updated_at',
        )
