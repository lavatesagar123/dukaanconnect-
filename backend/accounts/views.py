from datetime import datetime, time, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from orders.models import Order
from shops.models import Shop
from .models import OwnerProfile
from .serializers import (
    ChangePasswordSerializer,
    RegisterSerializer,
    ShopSettingsSerializer,
    serialize_shop,
    serialize_user,
)
from .utils import normalize_indian_mobile, strip_mobile_formatting

User = get_user_model()

GENERIC_LOGIN_ERROR = 'Invalid email/mobile number or password.'


def find_user_by_identifier(identifier):
    # 1. Exact case-insensitive username
    user = User.objects.filter(username__iexact=identifier).first()
    if user:
        return user

    # 2. Exact case-insensitive email (only if non-empty)
    if identifier and '@' in identifier:
        user = User.objects.filter(email__iexact=identifier).first()
        if user:
            return user

    # 3. Mobile lookup (normalized Indian 91XXXXXXXXXX or stripped raw)
    candidates = []
    normalized = normalize_indian_mobile(identifier)
    stripped = strip_mobile_formatting(identifier)
    if normalized:
        candidates.append(normalized)
    if stripped and stripped not in candidates:
        candidates.append(stripped)

    if candidates:
        profile = (
            OwnerProfile.objects.select_related('user')
            .filter(mobile_number__in=candidates)
            .first()
        )
        if profile:
            return profile.user

        shop = (
            Shop.objects.select_related('owner')
            .filter(whatsapp_number__in=candidates)
            .first()
        )
        if shop:
            return shop.owner

    return None


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        raw_identifier = request.data.get('identifier', '')
        identifier = raw_identifier.strip() if isinstance(raw_identifier, str) else ''
        password = request.data.get('password', '')

        errors = {}
        if not identifier:
            errors['identifier'] = ['Email, username, or mobile number is required.']
        if not password or not isinstance(password, str):
            errors['password'] = ['Password is required.']
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        user = find_user_by_identifier(identifier)
        if user is None or not user.is_active or not user.check_password(password):
            return Response(
                {'detail': GENERIC_LOGIN_ERROR},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        refresh = RefreshToken.for_user(user)
        shop = user.shops.first()
        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': serialize_user(user),
                'shop': serialize_shop(shop, request=request),
            },
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        shop = user.shops.first()
        user_data = serialize_user(user)
        return Response(
            {
                'username': user_data['username'],
                'user': user_data,
                'shop': serialize_shop(shop, request=request),
            },
            status=status.HTTP_200_OK,
        )


class DashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        shop = user.shops.first()
        user_data = serialize_user(user)

        today = timezone.localdate()
        current_tz = timezone.get_current_timezone()

        def day_bounds(target_date):
            start = timezone.make_aware(
                datetime.combine(target_date, time.min), current_tz
            )
            end = start + timedelta(days=1)
            return start, end

        if not shop:
            sales_overview = [
                {
                    'date': (today - timedelta(days=offset)).isoformat(),
                    'day': (today - timedelta(days=offset)).strftime('%a'),
                    'amount': 0,
                }
                for offset in range(6, -1, -1)
            ]
            return Response(
                {
                    'user': user_data,
                    'shop': None,
                    'stats': {
                        'today_orders': 0,
                        'today_sales': 0,
                        'pending_payments': 0,
                        'pending_orders_count': 0,
                        'week_total_sales': 0,
                    },
                    'recent_orders': [],
                    'sales_overview': sales_overview,
                },
                status=status.HTTP_200_OK,
            )

        active_orders = Order.objects.filter(shop=shop).exclude(
            order_status='cancelled'
        )

        today_start, today_end = day_bounds(today)
        today_active_orders = active_orders.filter(
            created_at__gte=today_start, created_at__lt=today_end
        )
        today_orders_count = today_active_orders.count()
        today_sales = (
            today_active_orders.filter(payment_status='paid').aggregate(
                total=Sum('total_amount')
            )['total']
            or Decimal('0.00')
        )

        pending_qs = active_orders.filter(
            payment_status__in=('pending', 'pending_verification')
        )
        pending_payments = (
            pending_qs.aggregate(total=Sum('total_amount'))['total']
            or Decimal('0.00')
        )
        pending_orders_count = pending_qs.count()

        recent_qs = Order.objects.filter(shop=shop).order_by('-created_at')[:5]
        recent_orders = [
            {
                'id': order.id,
                'order_code': order.order_code,
                'customer_name': order.customer_name,
                'total_amount': float(order.total_amount),
                'order_status': order.order_status,
                'order_status_display': order.get_order_status_display(),
                'payment_status': order.payment_status,
                'payment_status_display': order.get_payment_status_display(),
                'created_at': order.created_at,
            }
            for order in recent_qs
        ]

        sales_overview = []
        week_total_sales = Decimal('0.00')
        for offset in range(6, -1, -1):
            target_date = today - timedelta(days=offset)
            start, end = day_bounds(target_date)
            day_total = (
                active_orders.filter(
                    payment_status='paid',
                    created_at__gte=start,
                    created_at__lt=end,
                ).aggregate(total=Sum('total_amount'))['total']
                or Decimal('0.00')
            )
            week_total_sales += day_total
            sales_overview.append(
                {
                    'date': target_date.isoformat(),
                    'day': target_date.strftime('%a'),
                    'amount': float(day_total),
                }
            )

        return Response(
            {
                'user': user_data,
                'shop': serialize_shop(shop, request=request),
                'stats': {
                    'today_orders': today_orders_count,
                    'today_sales': float(today_sales),
                    'pending_payments': float(pending_payments),
                    'pending_orders_count': pending_orders_count,
                    'week_total_sales': float(week_total_sales),
                },
                'recent_orders': recent_orders,
                'sales_overview': sales_overview,
            },
            status=status.HTTP_200_OK,
        )


class RegisterView(APIView):
    permission_classes = [AllowAny]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        user, shop = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'user': serialize_user(user),
                'shop': serialize_shop(shop, request=request),
            },
            status=status.HTTP_201_CREATED,
        )


class ShopSettingsView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        shop = request.user.shops.first()
        if not shop:
            return Response(
                {'detail': 'No shop is linked to this account.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(
            {
                'user': serialize_user(request.user),
                'shop': serialize_shop(shop, request=request),
            },
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        shop = request.user.shops.first()
        if not shop:
            return Response(
                {'detail': 'No shop is linked to this account.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = ShopSettingsSerializer(shop, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        shop = serializer.save()
        return Response(
            {
                'user': serialize_user(request.user),
                'shop': serialize_shop(shop, request=request),
            },
            status=status.HTTP_200_OK,
        )


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data, context={'request': request}
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password'])
        return Response(
            {'detail': 'Password updated successfully.'},
            status=status.HTTP_200_OK,
        )
