from django.conf import settings
from django.db import models

from shops.models import Shop


class ShopCategory(models.Model):
    code = models.SlugField(max_length=50, unique=True)
    name = models.CharField(max_length=100, unique=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']
        verbose_name_plural = 'Shop Categories'

    def __str__(self):
        return self.name


class PlatformSettings(models.Model):
    subscriptions_enabled = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = 'Platform Settings'

    def __str__(self):
        return f'PlatformSettings(subscriptions_enabled={self.subscriptions_enabled})'


class SubscriptionPlan(models.Model):
    code = models.SlugField(max_length=50, unique=True)
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    monthly_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    yearly_price = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    duration_days = models.PositiveIntegerField(default=30)
    max_products = models.PositiveIntegerField(null=True, blank=True)
    max_orders = models.PositiveIntegerField(null=True, blank=True)
    features = models.JSONField(default=list, blank=True)
    is_published = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['monthly_price', 'name']

    def __str__(self):
        return f'{self.name} (₹{self.monthly_price}/mo)'


class ShopSubscription(models.Model):
    STATUS_CHOICES = [
        ('active', 'Active'),
        ('pending_payment', 'Pending Payment'),
        ('expired', 'Expired'),
        ('cancelled', 'Cancelled'),
    ]

    BILLING_CYCLE_CHOICES = [
        ('monthly', 'Monthly'),
        ('yearly', 'Yearly'),
    ]

    shop = models.OneToOneField(
        Shop,
        on_delete=models.CASCADE,
        related_name='subscription',
    )
    plan = models.ForeignKey(
        SubscriptionPlan,
        on_delete=models.PROTECT,
        related_name='subscriptions',
    )
    status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default='active',
    )
    billing_cycle = models.CharField(
        max_length=16,
        choices=BILLING_CYCLE_CHOICES,
        default='monthly',
    )
    start_date = models.DateTimeField(null=True, blank=True)
    expiry_date = models.DateTimeField(null=True, blank=True)
    auto_renew = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f'{self.shop.name} - {self.plan.name} ({self.status})'


class SubscriptionPayment(models.Model):
    PAYMENT_METHOD_CHOICES = [
        ('free', 'Free Plan'),
        ('manual', 'Manual Admin Verification'),
        ('upi', 'UPI'),
        ('gateway', 'Payment Gateway'),
    ]

    VERIFICATION_STATUS_CHOICES = [
        ('verified', 'Verified'),
        ('pending_verification', 'Pending Verification'),
        ('rejected', 'Rejected'),
    ]

    subscription = models.ForeignKey(
        ShopSubscription,
        on_delete=models.CASCADE,
        related_name='payments',
    )
    plan = models.ForeignKey(
        SubscriptionPlan,
        on_delete=models.PROTECT,
        related_name='subscription_payments',
    )
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    payment_method = models.CharField(
        max_length=20,
        choices=PAYMENT_METHOD_CHOICES,
        default='manual',
    )
    transaction_reference = models.CharField(max_length=120, blank=True, default='')
    verification_status = models.CharField(
        max_length=24,
        choices=VERIFICATION_STATUS_CHOICES,
        default='pending_verification',
    )
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='verified_subscription_payments',
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.subscription.shop.name} - ₹{self.amount} ({self.verification_status})'


class SubscriptionHistory(models.Model):
    subscription = models.ForeignKey(
        ShopSubscription,
        on_delete=models.CASCADE,
        related_name='history',
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='subscription_history_changes',
    )
    action = models.CharField(max_length=60)
    previous_plan_name = models.CharField(max_length=100, blank=True)
    new_plan_name = models.CharField(max_length=100, blank=True)
    previous_status = models.CharField(max_length=24, blank=True)
    new_status = models.CharField(max_length=24, blank=True)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.subscription.shop.name}: {self.action}'


class AdminAuditLog(models.Model):
    admin_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='admin_audit_logs',
    )
    action = models.CharField(max_length=80)
    target_type = models.CharField(max_length=60)
    target_id = models.CharField(max_length=64, blank=True)
    details = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.action} ({self.target_type}:{self.target_id})'
