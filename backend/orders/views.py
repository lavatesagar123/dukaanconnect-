from decimal import Decimal
import re

from django.db import transaction
from django.db.models import Sum
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product
from shops.models import Shop
from .models import Cart, CartItem, Order, OrderItem
from .serializers import (
    CartItemAddSerializer,
    CartItemUpdateSerializer,
    CartSerializer,
    CheckoutSerializer,
    OrderSerializer,
)

CART_TOKEN_RE = re.compile(r'^[a-zA-Z0-9_-]{8,64}$')


def get_owner_shop(user):
    return user.shops.first()


def get_published_shop(slug):
    return (
        Shop.objects.filter(slug__iexact=slug, is_published=True)
        .exclude(approval_status='suspended')
        .first()
    )


def is_valid_cart_token(token):
    return bool(token and CART_TOKEN_RE.match(token))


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
            active_orders.filter(
                payment_status__in=('pending', 'pending_verification')
            ).aggregate(total=Sum('total_amount'))['total']
            or 0
        )

        history_qs = active_orders.order_by('-created_at')
        payment_filter = request.query_params.get('payment_status', '').strip()
        if payment_filter in ('paid', 'pending', 'pending_verification'):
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
                'upi_reference': order.upi_reference,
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


class PublicCartView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        shop = get_published_shop(slug)
        if not shop:
            return Response(
                {'detail': 'Store not found or unavailable for ordering.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        cart_token = (
            request.query_params.get('cart_token')
            or request.headers.get('X-Cart-Token')
            or ''
        ).strip()
        if not is_valid_cart_token(cart_token):
            return Response(
                {'detail': 'A valid cart token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart, _ = Cart.objects.get_or_create(shop=shop, cart_token=cart_token)
        return Response(
            CartSerializer(cart, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class PublicCartItemListView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, slug):
        shop = get_published_shop(slug)
        if not shop:
            return Response(
                {'detail': 'Store not found or unavailable for ordering.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = CartItemAddSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        cart_token = serializer.validated_data['cart_token'].strip()
        if not is_valid_cart_token(cart_token):
            return Response(
                {'detail': 'A valid cart token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        product_id = serializer.validated_data['product_id']
        quantity = serializer.validated_data['quantity']

        product = Product.objects.filter(
            pk=product_id, shop=shop, is_active=True
        ).first()
        if not product:
            return Response(
                {'detail': 'Product is not available in this store.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        if product.stock <= 0:
            return Response(
                {'detail': f'{product.name} is currently out of stock.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart, _ = Cart.objects.get_or_create(shop=shop, cart_token=cart_token)
        item = CartItem.objects.filter(cart=cart, product=product).first()
        new_quantity = (item.quantity if item else 0) + quantity

        if new_quantity > product.stock:
            return Response(
                {
                    'detail': (
                        f'Only {product.stock} {product.unit or "pcs"} '
                        f'of {product.name} available in stock.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if item:
            item.quantity = new_quantity
            item.save(update_fields=['quantity', 'updated_at'])
        else:
            CartItem.objects.create(cart=cart, product=product, quantity=new_quantity)

        return Response(
            CartSerializer(cart, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class PublicCartItemDetailView(APIView):
    permission_classes = [AllowAny]

    def _get_cart_token(self, request):
        return (
            request.data.get('cart_token')
            if isinstance(request.data, dict)
            else None
        ) or request.query_params.get('cart_token') or request.headers.get(
            'X-Cart-Token'
        ) or ''

    def patch(self, request, slug, item_id):
        shop = get_published_shop(slug)
        if not shop:
            return Response(
                {'detail': 'Store not found or unavailable for ordering.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = CartItemUpdateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        cart_token = serializer.validated_data['cart_token'].strip()
        if not is_valid_cart_token(cart_token):
            return Response(
                {'detail': 'A valid cart token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart = Cart.objects.filter(shop=shop, cart_token=cart_token).first()
        if not cart:
            return Response(
                {'detail': 'Cart not found.'}, status=status.HTTP_404_NOT_FOUND
            )

        item = (
            CartItem.objects.select_related('product')
            .filter(pk=item_id, cart=cart, product__shop=shop)
            .first()
        )
        if not item:
            return Response(
                {'detail': 'Cart item not found.'}, status=status.HTTP_404_NOT_FOUND
            )

        quantity = serializer.validated_data['quantity']
        if quantity == 0:
            item.delete()
        else:
            product = item.product
            if not product.is_active or product.stock <= 0:
                return Response(
                    {'detail': f'{product.name} is no longer available.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if quantity > product.stock:
                return Response(
                    {
                        'detail': (
                            f'Only {product.stock} {product.unit or "pcs"} '
                            f'of {product.name} available in stock.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
            item.quantity = quantity
            item.save(update_fields=['quantity', 'updated_at'])

        return Response(
            CartSerializer(cart, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def delete(self, request, slug, item_id):
        shop = get_published_shop(slug)
        if not shop:
            return Response(
                {'detail': 'Store not found or unavailable for ordering.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        cart_token = str(self._get_cart_token(request)).strip()
        if not is_valid_cart_token(cart_token):
            return Response(
                {'detail': 'A valid cart token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart = Cart.objects.filter(shop=shop, cart_token=cart_token).first()
        if not cart:
            return Response(
                {'detail': 'Cart not found.'}, status=status.HTTP_404_NOT_FOUND
            )

        item = CartItem.objects.filter(
            pk=item_id, cart=cart, product__shop=shop
        ).first()
        if not item:
            return Response(
                {'detail': 'Cart item not found.'}, status=status.HTTP_404_NOT_FOUND
            )

        item.delete()
        return Response(
            CartSerializer(cart, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class PublicCheckoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request, slug):
        shop = get_published_shop(slug)
        if not shop:
            return Response(
                {'detail': 'Store not found or unavailable for ordering.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        from platform_admin.subscriptions import check_order_limit
        allowed, limit_message = check_order_limit(shop)
        if not allowed:
            return Response(
                {'detail': limit_message},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = CheckoutSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        data = serializer.validated_data
        cart_token = data['cart_token'].strip()
        if not is_valid_cart_token(cart_token):
            return Response(
                {'detail': 'A valid cart token is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        fulfillment_type = data['fulfillment_type']
        if fulfillment_type == 'delivery' and not shop.delivery_available:
            return Response(
                {'detail': 'Delivery is not available for this store.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if fulfillment_type == 'pickup' and not shop.pickup_available:
            return Response(
                {'detail': 'Pickup is not available for this store.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment_method = data['payment_method']
        upi_reference = data['upi_reference'] if payment_method == 'upi' else ''
        if payment_method == 'upi' and not (shop.upi_id or shop.upi_qr_code):
            return Response(
                {'detail': 'UPI payment is not configured for this store.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        initial_payment_status = (
            'pending_verification' if payment_method == 'upi' else 'pending'
        )

        with transaction.atomic():
            cart = (
                Cart.objects.select_for_update()
                .filter(shop=shop, cart_token=cart_token)
                .first()
            )
            if not cart:
                return Response(
                    {'detail': 'Your cart is empty.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            cart_items = list(cart.items.select_related('product'))
            if not cart_items:
                return Response(
                    {'detail': 'Your cart is empty.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            product_ids = [ci.product_id for ci in cart_items]
            locked_products = {
                p.id: p
                for p in Product.objects.select_for_update().filter(
                    id__in=product_ids
                )
            }

            line_items_data = []
            subtotal = Decimal('0.00')

            for ci in cart_items:
                product = locked_products.get(ci.product_id)
                if not product or product.shop_id != shop.id or not product.is_active:
                    return Response(
                        {
                            'detail': (
                                f'"{ci.product.name}" is no longer available. '
                                'Please remove it from your cart.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if ci.quantity <= 0:
                    return Response(
                        {'detail': f'Invalid quantity for {product.name}.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if ci.quantity > product.stock:
                    return Response(
                        {
                            'detail': (
                                f'Only {product.stock} {product.unit or "pcs"} '
                                f'of {product.name} left in stock.'
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                unit_price = product.price
                line_total = (unit_price * ci.quantity).quantize(Decimal('0.01'))
                subtotal += line_total
                line_items_data.append((product, ci.quantity, unit_price, line_total))

            delivery_charge = Decimal('0.00')
            if fulfillment_type == 'delivery':
                threshold = shop.free_delivery_threshold
                if threshold is not None and subtotal >= threshold:
                    delivery_charge = Decimal('0.00')
                else:
                    delivery_charge = (shop.delivery_charge or Decimal('0.00')).quantize(
                        Decimal('0.01')
                    )
            total_amount = (subtotal + delivery_charge).quantize(Decimal('0.01'))

            order = Order.objects.create(
                shop=shop,
                customer_name=data['customer_name'],
                customer_phone=data['customer_phone'],
                customer_address=data['customer_address'],
                fulfillment_type=fulfillment_type,
                subtotal_amount=subtotal,
                delivery_charge=delivery_charge,
                total_amount=total_amount,
                payment_method=payment_method,
                payment_status=initial_payment_status,
                upi_reference=upi_reference,
                order_status='new',
                notes=data['notes'],
            )

            for product, qty, unit_price, line_total in line_items_data:
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    product_name=product.name,
                    quantity=qty,
                    unit_price=unit_price,
                    line_total=line_total,
                )
                product.stock -= qty
                product.save(update_fields=['stock', 'updated_at'])

            cart.items.all().delete()

        order_data = OrderSerializer(
            Order.objects.prefetch_related('items').get(pk=order.pk)
        ).data
        return Response(
            {
                'order': order_data,
                'shop': {
                    'name': shop.name,
                    'slug': shop.slug,
                    'whatsapp_number': shop.whatsapp_number,
                },
            },
            status=status.HTTP_201_CREATED,
        )
