from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.text import slugify
from rest_framework import serializers

from shops.models import Shop
from .models import (
    AdminAuditLog,
    PlatformSettings,
    ShopCategory,
    ShopSubscription,
    SubscriptionHistory,
    SubscriptionPayment,
    SubscriptionPlan,
)

User = get_user_model()


def serialize_admin_user(user):
    full_name = f'{user.first_name} {user.last_name}'.strip() or user.username
    return {
        'id': user.id,
        'username': user.username,
        'full_name': full_name,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'email': user.email,
        'role': 'SUPER_ADMIN' if user.is_superuser else 'USER',
        'is_superuser': user.is_superuser,
        'date_joined': user.date_joined,
    }


class AdminShopCategorySerializer(serializers.ModelSerializer):
    code = serializers.SlugField(required=False, allow_blank=True)

    class Meta:
        model = ShopCategory
        fields = ('id', 'code', 'name', 'is_active', 'created_at')
        read_only_fields = ('id', 'created_at')

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Category name must be at least 2 characters.')
        return cleaned

    def validate(self, attrs):
        if not self.instance and not (attrs.get('code') or '').strip():
            attrs['code'] = slugify(attrs['name']).replace('-', '_')
        return attrs


class AdminSubscriptionPlanSerializer(serializers.ModelSerializer):
    code = serializers.SlugField(required=False, allow_blank=True)
    features = serializers.ListField(
        child=serializers.CharField(max_length=200),
        required=False,
        default=list,
    )

    class Meta:
        model = SubscriptionPlan
        fields = (
            'id',
            'code',
            'name',
            'description',
            'monthly_price',
            'yearly_price',
            'duration_days',
            'max_products',
            'max_orders',
            'features',
            'is_published',
            'is_active',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError('Plan name must be at least 2 characters.')
        return cleaned

    def validate_monthly_price(self, value):
        if value < 0:
            raise serializers.ValidationError('Monthly price cannot be negative.')
        return value

    def validate_yearly_price(self, value):
        if value < 0:
            raise serializers.ValidationError('Yearly price cannot be negative.')
        return value

    def validate(self, attrs):
        if not self.instance and not (attrs.get('code') or '').strip():
            attrs['code'] = slugify(attrs['name'])
        return attrs


class PlatformSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformSettings
        fields = ('subscriptions_enabled', 'updated_at')
        read_only_fields = ('updated_at',)


class SubscriptionPaymentSerializer(serializers.ModelSerializer):
    plan_name = serializers.CharField(source='plan.name', read_only=True)
    payment_method_display = serializers.CharField(
        source='get_payment_method_display', read_only=True
    )
    verification_status_display = serializers.CharField(
        source='get_verification_status_display', read_only=True
    )

    class Meta:
        model = SubscriptionPayment
        fields = (
            'id',
            'plan',
            'plan_name',
            'amount',
            'payment_method',
            'payment_method_display',
            'transaction_reference',
            'verification_status',
            'verification_status_display',
            'notes',
            'verified_at',
            'created_at',
        )


class SubscriptionHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = SubscriptionHistory
        fields = (
            'id',
            'action',
            'previous_plan_name',
            'new_plan_name',
            'previous_status',
            'new_status',
            'note',
            'changed_by_name',
            'created_at',
        )

    def get_changed_by_name(self, obj):
        if not obj.changed_by:
            return 'System'
        if obj.changed_by.is_superuser:
            return 'Super Admin'
        return (
            f'{obj.changed_by.first_name} {obj.changed_by.last_name}'.strip()
            or obj.changed_by.username
        )


class ShopSubscriptionSerializer(serializers.ModelSerializer):
    shop_id = serializers.IntegerField(source='shop.id', read_only=True)
    shop_name = serializers.CharField(source='shop.name', read_only=True)
    owner_name = serializers.SerializerMethodField()
    plan_details = AdminSubscriptionPlanSerializer(source='plan', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    billing_cycle_display = serializers.CharField(
        source='get_billing_cycle_display', read_only=True
    )

    class Meta:
        model = ShopSubscription
        fields = (
            'id',
            'shop_id',
            'shop_name',
            'owner_name',
            'plan',
            'plan_details',
            'status',
            'status_display',
            'billing_cycle',
            'billing_cycle_display',
            'start_date',
            'expiry_date',
            'auto_renew',
            'created_at',
            'updated_at',
        )

    def get_owner_name(self, obj):
        owner = obj.shop.owner
        return f'{owner.first_name} {owner.last_name}'.strip() or owner.username


class AdminShopUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shop
        fields = ('approval_status', 'is_published', 'is_open')


class AdminAuditLogSerializer(serializers.ModelSerializer):
    admin_username = serializers.CharField(source='admin_user.username', read_only=True, default='')

    class Meta:
        model = AdminAuditLog
        fields = (
            'id',
            'admin_username',
            'action',
            'target_type',
            'target_id',
            'details',
            'created_at',
        )


class AdminProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('first_name', 'last_name', 'email')


class AdminChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True, trim_whitespace=False)
    new_password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate(self, attrs):
        if attrs['new_password'] != attrs['confirm_password']:
            raise serializers.ValidationError(
                {'confirm_password': ['New passwords do not match.']}
            )
        user = self.context['request'].user
        if not user.check_password(attrs['current_password']):
            raise serializers.ValidationError(
                {'current_password': ['Current password is incorrect.']}
            )
        try:
            validate_password(attrs['new_password'], user=user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'new_password': list(exc.messages)})
        return attrs
