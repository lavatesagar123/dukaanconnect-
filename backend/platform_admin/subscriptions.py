from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from orders.models import Order
from products.models import Product
from .models import (
    PlatformSettings,
    ShopSubscription,
    SubscriptionHistory,
    SubscriptionPayment,
    SubscriptionPlan,
)

DEFAULT_PLANS = [
    {
        'code': 'free',
        'name': 'Free',
        'description': 'Start selling on WhatsApp with essential store features.',
        'monthly_price': Decimal('0.00'),
        'yearly_price': Decimal('0.00'),
        'duration_days': 365,
        'max_products': 20,
        'max_orders': None,
        'features': [
            'Public Shop Page',
            'Up to 20 products',
            'WhatsApp Cart & Checkout',
            'UPI & Cash on Delivery',
        ],
        'is_published': True,
        'is_active': True,
    },
    {
        'code': 'basic',
        'name': 'Basic',
        'description': 'Grow your local business with more products and priority tools.',
        'monthly_price': Decimal('199.00'),
        'yearly_price': Decimal('1990.00'),
        'duration_days': 30,
        'max_products': 100,
        'max_orders': None,
        'features': [
            'Everything in Free',
            'Up to 100 products',
            'Configurable Delivery Charges',
            'Sales & Payment Tracking',
        ],
        'is_published': True,
        'is_active': True,
    },
    {
        'code': 'premium',
        'name': 'Premium',
        'description': 'Unlimited catalog capacity for high-volume stores.',
        'monthly_price': Decimal('499.00'),
        'yearly_price': Decimal('4990.00'),
        'duration_days': 30,
        'max_products': None,
        'max_orders': None,
        'features': [
            'Everything in Basic',
            'Unlimited products',
            'Unlimited orders',
            'Priority support',
        ],
        'is_published': True,
        'is_active': True,
    },
]


def get_platform_settings():
    obj, _ = PlatformSettings.objects.get_or_create(
        pk=1, defaults={'subscriptions_enabled': True}
    )
    return obj


def is_subscriptions_enabled():
    return get_platform_settings().subscriptions_enabled


def has_active_published_plans():
    return SubscriptionPlan.objects.filter(
        is_active=True, is_published=True
    ).exists()


def is_subscription_enforcement_active():
    return is_subscriptions_enabled() and has_active_published_plans()


def ensure_default_plans():
    for plan_data in DEFAULT_PLANS:
        SubscriptionPlan.objects.get_or_create(
            code=plan_data['code'], defaults=plan_data
        )


def get_free_plan():
    ensure_default_plans()
    return (
        SubscriptionPlan.objects.filter(code='free').first()
        or SubscriptionPlan.objects.filter(monthly_price=0, is_active=True).first()
    )


def get_plan_price(plan, billing_cycle='monthly'):
    if billing_cycle == 'yearly':
        return plan.yearly_price or (plan.monthly_price * 12)
    return plan.monthly_price


def get_billing_duration_days(plan, billing_cycle='monthly'):
    if billing_cycle == 'yearly':
        return 365
    return plan.duration_days or 30


def refresh_subscription_expiry(subscription):
    if (
        subscription
        and subscription.status == 'active'
        and subscription.expiry_date is not None
        and subscription.expiry_date < timezone.now()
    ):
        prev = subscription.status
        subscription.status = 'expired'
        subscription.save(update_fields=['status', 'updated_at'])
        SubscriptionHistory.objects.create(
            subscription=subscription,
            changed_by=None,
            action='auto_expired',
            previous_plan_name=subscription.plan.name,
            new_plan_name=subscription.plan.name,
            previous_status=prev,
            new_status='expired',
            note='Subscription expired automatically.',
        )
    return subscription


def get_or_refresh_shop_subscription(shop):
    sub = (
        ShopSubscription.objects.select_related('plan')
        .filter(shop=shop)
        .first()
    )
    if sub:
        return refresh_subscription_expiry(sub)
    return None


@transaction.atomic
def create_initial_subscription(shop, owner, plan=None, billing_cycle='monthly'):
    """
    Create a shop subscription during registration ONLY when subscriptions are
    enabled and at least one active, published plan exists.
    When disabled or no plans exist, grant unlimited access without creating
    a misleading Free plan subscription or payment record.
    """
    ensure_default_plans()
    if not is_subscription_enforcement_active():
        return None

    if plan is None:
        chosen_plan = get_free_plan()
        billing_cycle = 'monthly'
        price = Decimal('0.00')
    else:
        chosen_plan = plan
        price = get_plan_price(chosen_plan, billing_cycle)

    now = timezone.now()

    if price == 0:
        status = 'active'
        start_date = now
        expiry_date = None if chosen_plan.code == 'free' else now + timedelta(
            days=get_billing_duration_days(chosen_plan, billing_cycle)
        )
    else:
        status = 'pending_payment'
        start_date = None
        expiry_date = None

    sub, created = ShopSubscription.objects.get_or_create(
        shop=shop,
        defaults={
            'plan': chosen_plan,
            'status': status,
            'billing_cycle': billing_cycle,
            'start_date': start_date,
            'expiry_date': expiry_date,
        },
    )

    if created:
        SubscriptionPayment.objects.create(
            subscription=sub,
            plan=chosen_plan,
            amount=price,
            payment_method='free' if price == 0 else 'upi',
            verification_status='verified' if price == 0 else 'pending_verification',
            verified_at=now if price == 0 else None,
            notes=(
                'Free plan activated automatically on registration.'
                if price == 0
                else 'Awaiting payment verification before activation.'
            ),
        )
        SubscriptionHistory.objects.create(
            subscription=sub,
            changed_by=owner,
            action='created_on_registration',
            previous_plan_name='',
            new_plan_name=chosen_plan.name,
            previous_status='',
            new_status=status,
            note='Subscription created during shop registration.',
        )

    return sub


def check_product_limit(shop):
    """
    Returns (allowed: bool, error_message: str).
    Grants unlimited access when the subscription system or all plans are disabled.
    """
    if not is_subscription_enforcement_active():
        return True, ''

    sub = get_or_refresh_shop_subscription(shop)
    if not sub:
        free_plan = get_free_plan()
        limit = free_plan.max_products if free_plan else None
    elif sub.status == 'expired':
        return False, (
            f'Your {sub.plan.name} subscription has expired. '
            'Please renew or switch plans in My Subscription to add new products.'
        )
    elif sub.status == 'cancelled':
        return False, (
            'Your subscription is cancelled. Please activate a plan in '
            'My Subscription to add new products.'
        )
    elif sub.status == 'pending_payment':
        free_plan = get_free_plan()
        limit = free_plan.max_products if free_plan else None
    else:
        limit = sub.plan.max_products

    if limit is not None:
        current_count = Product.objects.filter(shop=shop).count()
        if current_count >= limit:
            plan_name = sub.plan.name if (sub and sub.status == 'active') else 'Free'
            return False, (
                f'Product limit reached ({current_count}/{limit}) on your '
                f'{plan_name} plan. Upgrade your plan in My Subscription to add more products.'
            )

    return True, ''


def check_order_limit(shop):
    """
    Returns (allowed: bool, error_message: str).
    Grants unlimited access when the subscription system or all plans are disabled.
    """
    if not is_subscription_enforcement_active():
        return True, ''

    sub = get_or_refresh_shop_subscription(shop)
    if not sub or sub.status != 'active':
        return True, ''

    limit = sub.plan.max_orders
    if limit is not None:
        start = sub.start_date or (timezone.now() - timedelta(days=30))
        current_count = (
            Order.objects.filter(shop=shop, created_at__gte=start)
            .exclude(order_status='cancelled')
            .count()
        )
        if current_count >= limit:
            return False, (
                'This store has reached its monthly order limit. '
                'Please contact the shop owner.'
            )
    return True, ''
