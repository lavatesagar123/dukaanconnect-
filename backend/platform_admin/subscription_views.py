from datetime import timedelta

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import Order
from products.models import Product
from shops.models import Shop
from .models import (
    ShopSubscription,
    SubscriptionHistory,
    SubscriptionPayment,
    SubscriptionPlan,
)
from .permissions import IsSuperAdmin
from .serializers import (
    AdminSubscriptionPlanSerializer,
    PlatformSettingsSerializer,
    ShopSubscriptionSerializer,
    SubscriptionHistorySerializer,
    SubscriptionPaymentSerializer,
)
from .subscriptions import (
    ensure_default_plans,
    get_billing_duration_days,
    get_free_plan,
    get_or_refresh_shop_subscription,
    get_plan_price,
    get_platform_settings,
    has_active_published_plans,
    is_subscription_enforcement_active,
    is_subscriptions_enabled,
)
from .views import log_admin_action

NO_PLAN_TITLE = 'Subscription Not Required'
NO_PLAN_MESSAGE = (
    'The subscription system is currently disabled by the administrator. '
    'Your shop has full access to all features without any subscription '
    'limits or payment requirements.'
)
UNLIMITED_ACCESS_STATUS = 'Full Access – Unlimited'


class PublicSubscriptionPlansView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        ensure_default_plans()
        enabled = is_subscriptions_enabled()
        plans = []
        if enabled:
            qs = SubscriptionPlan.objects.filter(
                is_active=True, is_published=True
            ).order_by('monthly_price', 'name')
            plans = AdminSubscriptionPlanSerializer(qs, many=True).data
        return Response(
            {
                'subscriptions_enabled': enabled,
                'has_available_plans': len(plans) > 0,
                'plans': plans,
            },
            status=status.HTTP_200_OK,
        )


class PlatformSettingsView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        obj = get_platform_settings()
        return Response(PlatformSettingsSerializer(obj).data)

    def patch(self, request):
        obj = get_platform_settings()
        previous = obj.subscriptions_enabled
        serializer = PlatformSettingsSerializer(obj, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        obj = serializer.save()
        log_admin_action(
            request.user,
            'toggle_subscriptions',
            'platform_settings',
            obj.id,
            f'subscriptions_enabled: {previous} -> {obj.subscriptions_enabled}',
        )
        return Response(PlatformSettingsSerializer(obj).data)


class OwnerMySubscriptionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        ensure_default_plans()
        enabled = is_subscriptions_enabled()
        plans_available = has_active_published_plans()
        subscription_required = enabled and plans_available
        shop = request.user.shops.first()
        if not shop:
            return Response(
                {
                    'subscriptions_enabled': enabled,
                    'has_available_plans': plans_available,
                    'subscription_required': subscription_required,
                    'access_status': UNLIMITED_ACCESS_STATUS if not subscription_required else '',
                    'notice_title': NO_PLAN_TITLE if not subscription_required else '',
                    'notice_message': NO_PLAN_MESSAGE if not subscription_required else '',
                    'subscription': None,
                    'usage': {
                        'products_count': 0,
                        'max_products': None,
                        'orders_count': 0,
                        'max_orders': None,
                    },
                    'available_plans': [],
                    'history': [],
                    'payments': [],
                },
                status=status.HTTP_200_OK,
            )

        products_count = Product.objects.filter(shop=shop).count()
        sub = get_or_refresh_shop_subscription(shop)

        order_start = (
            sub.start_date
            if (sub and sub.start_date)
            else timezone.now() - timedelta(days=30)
        )
        orders_count = (
            Order.objects.filter(shop=shop, created_at__gte=order_start)
            .exclude(order_status='cancelled')
            .count()
        )

        # When subscriptions are disabled or no plans are available:
        # grant unlimited access and hide misleading Free plan payment/history.
        # Existing DB records are never deleted or overwritten.
        if not subscription_required:
            return Response(
                {
                    'subscriptions_enabled': enabled,
                    'has_available_plans': plans_available,
                    'subscription_required': False,
                    'access_status': UNLIMITED_ACCESS_STATUS,
                    'notice_title': NO_PLAN_TITLE,
                    'notice_message': NO_PLAN_MESSAGE,
                    'subscription': None,
                    'usage': {
                        'products_count': products_count,
                        'max_products': None,
                        'orders_count': orders_count,
                        'max_orders': None,
                    },
                    'available_plans': [],
                    'history': [],
                    'payments': [],
                },
                status=status.HTTP_200_OK,
            )

        plans_qs = SubscriptionPlan.objects.filter(
            is_active=True, is_published=True
        ).order_by('monthly_price', 'name')
        available_plans = AdminSubscriptionPlanSerializer(
            plans_qs, many=True
        ).data

        history = (
            SubscriptionHistorySerializer(sub.history.all()[:30], many=True).data
            if sub
            else []
        )
        payments = (
            SubscriptionPaymentSerializer(sub.payments.all()[:30], many=True).data
            if sub
            else []
        )

        return Response(
            {
                'subscriptions_enabled': enabled,
                'has_available_plans': plans_available,
                'subscription_required': True,
                'access_status': sub.get_status_display() if sub else 'No Plan Assigned',
                'notice_title': '',
                'notice_message': '',
                'subscription': ShopSubscriptionSerializer(sub).data if sub else None,
                'usage': {
                    'products_count': products_count,
                    'max_products': sub.plan.max_products if sub else None,
                    'orders_count': orders_count,
                    'max_orders': sub.plan.max_orders if sub else None,
                },
                'available_plans': available_plans,
                'history': history,
                'payments': payments,
            },
            status=status.HTTP_200_OK,
        )


class OwnerChangeSubscriptionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        if not is_subscription_enforcement_active():
            return Response(
                {'detail': NO_PLAN_MESSAGE},
                status=status.HTTP_400_BAD_REQUEST,
            )

        shop = request.user.shops.first()
        if not shop:
            return Response(
                {'detail': 'No shop is linked to this account.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        plan_id = request.data.get('plan_id')
        billing_cycle = request.data.get('billing_cycle', 'monthly')
        transaction_reference = str(
            request.data.get('transaction_reference', '')
        ).strip()[:120]

        if billing_cycle not in ('monthly', 'yearly'):
            return Response(
                {'billing_cycle': ['Choose monthly or yearly.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        plan = SubscriptionPlan.objects.filter(
            pk=plan_id, is_active=True, is_published=True
        ).first()
        if not plan:
            return Response(
                {'detail': 'Selected subscription plan is not available.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        price = get_plan_price(plan, billing_cycle)
        now = timezone.now()

        with transaction.atomic():
            sub = get_or_refresh_shop_subscription(shop)
            prev_plan_name = sub.plan.name if sub else ''
            prev_status = sub.status if sub else ''

            if not sub:
                sub = ShopSubscription.objects.create(
                    shop=shop,
                    plan=plan,
                    status='active' if price == 0 else 'pending_payment',
                    billing_cycle=billing_cycle,
                    start_date=now if price == 0 else None,
                    expiry_date=None,
                )
            else:
                sub.plan = plan
                sub.billing_cycle = billing_cycle
                if price == 0:
                    sub.status = 'active'
                    sub.start_date = now
                    sub.expiry_date = None
                else:
                    # Paid plan NEVER activates without verified payment
                    sub.status = 'pending_payment'
                sub.save()

            SubscriptionPayment.objects.create(
                subscription=sub,
                plan=plan,
                amount=price,
                payment_method='free' if price == 0 else 'upi',
                transaction_reference='' if price == 0 else transaction_reference,
                verification_status=(
                    'verified' if price == 0 else 'pending_verification'
                ),
                verified_at=now if price == 0 else None,
                notes=(
                    'Switched to Free plan.'
                    if price == 0
                    else 'Owner requested plan change. Awaiting payment verification.'
                ),
            )
            SubscriptionHistory.objects.create(
                subscription=sub,
                changed_by=request.user,
                action='owner_plan_change',
                previous_plan_name=prev_plan_name,
                new_plan_name=plan.name,
                previous_status=prev_status,
                new_status=sub.status,
                note=(
                    'Switched to Free plan.'
                    if price == 0
                    else f'Requested {plan.name} ({billing_cycle}); pending verification.'
                ),
            )

        return Response(
            ShopSubscriptionSerializer(sub).data,
            status=status.HTTP_200_OK,
        )


class AdminShopSubscriptionListView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        ensure_default_plans()
        free_plan = get_free_plan()
        shops = Shop.objects.select_related('owner').order_by('-created_at')
        results = []
        for shop in shops:
            sub = get_or_refresh_shop_subscription(shop)
            if not sub and free_plan:
                sub = ShopSubscription.objects.create(
                    shop=shop,
                    plan=free_plan,
                    status='active',
                    billing_cycle='monthly',
                    start_date=timezone.now(),
                    expiry_date=None,
                )
            data = ShopSubscriptionSerializer(sub).data
            data['history'] = SubscriptionHistorySerializer(
                sub.history.all()[:10], many=True
            ).data
            data['payments'] = SubscriptionPaymentSerializer(
                sub.payments.all()[:10], many=True
            ).data
            results.append(data)
        return Response(results)


class AdminShopSubscriptionDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def patch(self, request, shop_id):
        ensure_default_plans()
        shop = get_object_or_404(Shop, pk=shop_id)
        action = (request.data.get('action') or 'assign').strip()
        plan_id = request.data.get('plan_id')
        billing_cycle = (request.data.get('billing_cycle') or 'monthly').strip()
        new_status = (request.data.get('status') or '').strip()
        transaction_reference = str(
            request.data.get('transaction_reference', '')
        ).strip()[:120]
        note = str(request.data.get('note', '')).strip()
        verify_payment = bool(request.data.get('verify_payment', False))

        if billing_cycle not in ('monthly', 'yearly'):
            billing_cycle = 'monthly'

        now = timezone.now()
        with transaction.atomic():
            sub = get_or_refresh_shop_subscription(shop)
            if not sub:
                free_plan = get_free_plan()
                sub = ShopSubscription.objects.create(
                    shop=shop,
                    plan=free_plan,
                    status='active',
                    billing_cycle='monthly',
                    start_date=now,
                    expiry_date=None,
                )

            prev_plan_name = sub.plan.name
            prev_status = sub.status

            if plan_id:
                plan = get_object_or_404(SubscriptionPlan, pk=plan_id)
                sub.plan = plan

            sub.billing_cycle = billing_cycle

            if action == 'cancel':
                sub.status = 'cancelled'
            elif action == 'renew':
                sub.status = 'active'
                base = (
                    sub.expiry_date
                    if (sub.expiry_date and sub.expiry_date > now)
                    else now
                )
                sub.start_date = sub.start_date or now
                sub.expiry_date = (
                    None
                    if sub.plan.code == 'free'
                    else base
                    + timedelta(
                        days=get_billing_duration_days(sub.plan, billing_cycle)
                    )
                )
            elif new_status in ('active', 'pending_payment', 'expired', 'cancelled'):
                sub.status = new_status
                if new_status == 'active':
                    sub.start_date = now
                    sub.expiry_date = (
                        None
                        if sub.plan.code == 'free'
                        else now
                        + timedelta(
                            days=get_billing_duration_days(sub.plan, billing_cycle)
                        )
                    )
            else:
                sub.status = 'active'
                sub.start_date = now
                sub.expiry_date = (
                    None
                    if sub.plan.code == 'free'
                    else now
                    + timedelta(
                        days=get_billing_duration_days(sub.plan, billing_cycle)
                    )
                )

            sub.save()

            if verify_payment or action in ('assign', 'renew'):
                price = get_plan_price(sub.plan, billing_cycle)
                if verify_payment:
                    pending_payment = sub.payments.filter(
                        verification_status='pending_verification'
                    ).first()
                    if pending_payment:
                        pending_payment.verification_status = 'verified'
                        pending_payment.verified_by = request.user
                        pending_payment.verified_at = now
                        if transaction_reference:
                            pending_payment.transaction_reference = (
                                transaction_reference
                            )
                        pending_payment.notes = note or 'Verified by Super Admin.'
                        pending_payment.save()
                    else:
                        SubscriptionPayment.objects.create(
                            subscription=sub,
                            plan=sub.plan,
                            amount=price,
                            payment_method='free' if price == 0 else 'manual',
                            transaction_reference=transaction_reference,
                            verification_status='verified',
                            verified_by=request.user,
                            verified_at=now,
                            notes=note or 'Manually verified by Super Admin.',
                        )

            SubscriptionHistory.objects.create(
                subscription=sub,
                changed_by=request.user,
                action=f'admin_{action}',
                previous_plan_name=prev_plan_name,
                new_plan_name=sub.plan.name,
                previous_status=prev_status,
                new_status=sub.status,
                note=note or f'Admin action: {action}',
            )

            log_admin_action(
                request.user,
                'manage_shop_subscription',
                'shop_subscription',
                sub.id,
                (
                    f'Shop "{shop.name}": {prev_plan_name}({prev_status}) -> '
                    f'{sub.plan.name}({sub.status})'
                ),
            )

        data = ShopSubscriptionSerializer(sub).data
        data['history'] = SubscriptionHistorySerializer(
            sub.history.all()[:10], many=True
        ).data
        data['payments'] = SubscriptionPaymentSerializer(
            sub.payments.all()[:10], many=True
        ).data
        return Response(data)
