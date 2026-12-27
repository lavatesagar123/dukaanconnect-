from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.text import slugify
from rest_framework import serializers

from shops.models import Shop
from .models import AdminAuditLog, ShopCategory, SubscriptionPlan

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

    class Meta:
        model = SubscriptionPlan
        fields = (
            'id',
            'code',
            'name',
            'monthly_price',
            'max_products',
            'description',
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

    def validate(self, attrs):
        if not self.instance and not (attrs.get('code') or '').strip():
            attrs['code'] = slugify(attrs['name'])
        return attrs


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
