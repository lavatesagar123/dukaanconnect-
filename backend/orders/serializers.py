import re
from decimal import Decimal
from rest_framework import serializers

from .models import Cart, CartItem, Order, OrderItem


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
    fulfillment_type_display = serializers.CharField(
        source='get_fulfillment_type_display', read_only=True
    )

    class Meta:
        model = Order
        fields = (
            'id',
            'order_code',
            'customer_name',
            'customer_phone',
            'customer_address',
            'fulfillment_type',
            'fulfillment_type_display',
            'subtotal_amount',
            'delivery_charge',
            'total_amount',
            'payment_method',
            'payment_method_display',
            'payment_status',
            'payment_status_display',
            'upi_reference',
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
            'customer_address',
            'fulfillment_type',
            'subtotal_amount',
            'delivery_charge',
            'total_amount',
            'upi_reference',
            'notes',
            'items',
            'created_at',
            'updated_at',
        )


class CartItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source='product.id', read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)
    unit = serializers.CharField(source='product.unit', read_only=True)
    unit_price = serializers.DecimalField(
        source='product.price', max_digits=10, decimal_places=2, read_only=True
    )
    stock = serializers.IntegerField(source='product.stock', read_only=True)
    is_active = serializers.BooleanField(source='product.is_active', read_only=True)
    is_available = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    line_total = serializers.SerializerMethodField()

    class Meta:
        model = CartItem
        fields = (
            'id',
            'product_id',
            'product_name',
            'unit',
            'unit_price',
            'stock',
            'is_active',
            'is_available',
            'image_url',
            'quantity',
            'line_total',
        )

    def get_is_available(self, obj):
        return bool(obj.product.is_active and obj.product.stock > 0)

    def get_image_url(self, obj):
        if not obj.product.image:
            return None
        request = self.context.get('request')
        url = obj.product.image.url
        return request.build_absolute_uri(url) if request else url

    def get_line_total(self, obj):
        return obj.product.price * obj.quantity


class CartSerializer(serializers.ModelSerializer):
    shop_slug = serializers.CharField(source='shop.slug', read_only=True)
    items = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()
    subtotal_amount = serializers.SerializerMethodField()
    total_amount = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = (
            'shop_slug',
            'cart_token',
            'items',
            'item_count',
            'subtotal_amount',
            'total_amount',
            'updated_at',
        )

    def _get_items(self, obj):
        if not hasattr(self, '_cached_items'):
            self._cached_items = list(
                obj.items.select_related('product').filter(
                    product__shop=obj.shop
                )
            )
        return self._cached_items

    def get_items(self, obj):
        return CartItemSerializer(
            self._get_items(obj), many=True, context=self.context
        ).data

    def get_item_count(self, obj):
        return sum(item.quantity for item in self._get_items(obj))

    def get_subtotal_amount(self, obj):
        subtotal = sum(
            (item.product.price * item.quantity for item in self._get_items(obj)),
            Decimal('0.00'),
        )
        return subtotal.quantize(Decimal('0.01'))

    def get_total_amount(self, obj):
        return self.get_subtotal_amount(obj)


class CartItemAddSerializer(serializers.Serializer):
    cart_token = serializers.CharField(max_length=64)
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, default=1)


class CartItemUpdateSerializer(serializers.Serializer):
    cart_token = serializers.CharField(max_length=64)
    quantity = serializers.IntegerField(min_value=0)


class CheckoutSerializer(serializers.Serializer):
    cart_token = serializers.CharField(max_length=64)
    customer_name = serializers.CharField(max_length=120)
    customer_phone = serializers.CharField(max_length=20)
    fulfillment_type = serializers.ChoiceField(
        choices=Order.FULFILLMENT_TYPE_CHOICES,
        default='pickup',
    )
    customer_address = serializers.CharField(required=False, allow_blank=True, default='')
    payment_method = serializers.ChoiceField(
        choices=Order.PAYMENT_METHOD_CHOICES,
        default='cash',
    )
    upi_reference = serializers.CharField(
        max_length=100, required=False, allow_blank=True, default=''
    )
    notes = serializers.CharField(required=False, allow_blank=True, default='')

    def validate_customer_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Please enter your full name.')
        return cleaned

    def validate_customer_phone(self, value):
        cleaned = (value or '').strip()
        if not re.fullmatch(r'\d{10}', cleaned):
            raise serializers.ValidationError(
                'Enter exactly a 10-digit mobile number.'
            )
        return cleaned

    def validate(self, attrs):
        fulfillment_type = attrs.get('fulfillment_type', 'pickup')
        address = (attrs.get('customer_address') or '').strip()
        if fulfillment_type == 'delivery' and len(address) < 5:
            raise serializers.ValidationError(
                {'customer_address': 'Delivery address is required for home delivery.'}
            )
        attrs['customer_address'] = address
        attrs['upi_reference'] = (attrs.get('upi_reference') or '').strip()
        attrs['notes'] = (attrs.get('notes') or '').strip()
        return attrs
