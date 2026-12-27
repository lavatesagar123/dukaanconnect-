import os
import re
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils.text import slugify
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers

from shops.models import Shop
from .models import OwnerProfile
from .utils import normalize_indian_mobile

User = get_user_model()

ALLOWED_LOGO_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
ALLOWED_LOGO_FORMATS = {'JPEG', 'PNG', 'WEBP'}
MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024
GST_REGEX = re.compile(r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$')


def serialize_user(user):
    profile = getattr(user, 'profile', None)
    full_name = f'{user.first_name} {user.last_name}'.strip() or user.username
    return {
        'id': user.id,
        'username': user.username,
        'full_name': full_name,
        'mobile_number': profile.mobile_number if profile else '',
        'email': user.email,
        'role': 'SUPER_ADMIN' if user.is_superuser else 'SHOP_OWNER',
        'is_superuser': bool(user.is_superuser),
    }


def serialize_shop(shop, request=None):
    if shop is None:
        return None
    logo_url = None
    if shop.logo:
        logo_url = shop.logo.url
        if request is not None:
            logo_url = request.build_absolute_uri(logo_url)
    upi_qr_code_url = None
    if shop.upi_qr_code:
        upi_qr_code_url = shop.upi_qr_code.url
        if request is not None:
            upi_qr_code_url = request.build_absolute_uri(upi_qr_code_url)
    return {
        'id': shop.id,
        'name': shop.name,
        'slug': shop.slug,
        'shop_category': shop.shop_category,
        'shop_mobile_number': shop.whatsapp_number,
        'address': shop.address,
        'city': shop.city,
        'pin_code': shop.pin_code,
        'logo_url': logo_url,
        'upi_qr_code_url': upi_qr_code_url,
        'upi_id': shop.upi_id,
        'delivery_available': shop.delivery_available,
        'pickup_available': shop.pickup_available,
        'delivery_charge': str(shop.delivery_charge),
        'free_delivery_threshold': (
            str(shop.free_delivery_threshold)
            if shop.free_delivery_threshold is not None
            else None
        ),
        'gst_number': shop.gst_number,
        'is_open': shop.is_open,
    }


def generate_unique_shop_slug(shop_name):
    base_slug = slugify(shop_name) or 'shop'
    slug = base_slug
    counter = 2
    while Shop.objects.filter(slug=slug).exists():
        slug = f'{base_slug}-{counter}'
        counter += 1
    return slug


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=150, trim_whitespace=True)
    mobile_number = serializers.CharField(max_length=25, trim_whitespace=True)
    email = serializers.EmailField(required=False, allow_blank=True, default='')
    password = serializers.CharField(write_only=True, trim_whitespace=False)
    confirm_password = serializers.CharField(write_only=True, trim_whitespace=False)

    shop_name = serializers.CharField(max_length=150, trim_whitespace=True)
    shop_category = serializers.ChoiceField(choices=Shop.CATEGORY_CHOICES)
    shop_mobile_number = serializers.CharField(max_length=25, trim_whitespace=True)
    shop_address = serializers.CharField(
        min_length=5,
        max_length=500,
        trim_whitespace=True,
    )
    city = serializers.CharField(min_length=2, max_length=100, trim_whitespace=True)
    pin_code = serializers.CharField(max_length=6, trim_whitespace=True)
    shop_logo = serializers.FileField(required=False, allow_null=True)

    upi_id = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        default='',
        trim_whitespace=True,
    )
    delivery_available = serializers.BooleanField(required=True)
    pickup_available = serializers.BooleanField(required=True)
    gst_number = serializers.CharField(
        max_length=20,
        required=False,
        allow_blank=True,
        default='',
        trim_whitespace=True,
    )
    plan_id = serializers.IntegerField(required=False, allow_null=True, default=None)
    billing_cycle = serializers.ChoiceField(
        choices=[('monthly', 'Monthly'), ('yearly', 'Yearly')],
        required=False,
        default='monthly',
    )

    def validate_full_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError(
                'Full name must be at least 3 characters.'
            )
        return cleaned

    def validate_mobile_number(self, value):
        normalized = normalize_indian_mobile(value)
        if not normalized:
            raise serializers.ValidationError(
                'Enter a valid 10-digit Indian mobile number.'
            )
        if OwnerProfile.objects.filter(mobile_number=normalized).exists():
            raise serializers.ValidationError(
                'An account with this mobile number already exists.'
            )
        if User.objects.filter(username__iexact=normalized).exists():
            raise serializers.ValidationError(
                'An account with this mobile number already exists.'
            )
        return normalized

    def validate_email(self, value):
        cleaned = (value or '').strip().lower()
        if not cleaned:
            return ''
        if User.objects.filter(email__iexact=cleaned).exists():
            raise serializers.ValidationError(
                'An account with this email address already exists.'
            )
        return cleaned

    def validate_shop_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError(
                'Shop name must be at least 3 characters.'
            )
        return cleaned

    def validate_shop_mobile_number(self, value):
        normalized = normalize_indian_mobile(value)
        if not normalized:
            raise serializers.ValidationError(
                'Enter a valid 10-digit Indian shop mobile number.'
            )
        if Shop.objects.filter(whatsapp_number=normalized).exists():
            raise serializers.ValidationError(
                'A shop with this mobile number already exists.'
            )
        return normalized

    def validate_pin_code(self, value):
        cleaned = value.strip()
        if not re.fullmatch(r'[1-9]\d{5}', cleaned):
            raise serializers.ValidationError(
                'PIN code must be exactly 6 digits and cannot start with 0.'
            )
        return cleaned

    def validate_shop_logo(self, file):
        if not file:
            return None
        ext = os.path.splitext(file.name or '')[1].lower()
        if ext == '.svg' or getattr(file, 'content_type', '') == 'image/svg+xml':
            raise serializers.ValidationError(
                'SVG files are not allowed. Upload JPG, PNG, or WEBP.'
            )
        if ext not in ALLOWED_LOGO_EXTENSIONS:
            raise serializers.ValidationError(
                'Only JPG, JPEG, PNG, and WEBP images are allowed.'
            )
        if file.size > MAX_LOGO_SIZE_BYTES:
            raise serializers.ValidationError(
                'Logo image must be 2 MB or smaller.'
            )
        try:
            image = Image.open(file)
            image_format = (image.format or '').upper()
            image.verify()
        except (UnidentifiedImageError, OSError):
            raise serializers.ValidationError('Upload a valid image file.')
        if image_format not in ALLOWED_LOGO_FORMATS:
            raise serializers.ValidationError(
                'Only JPG, JPEG, PNG, and WEBP images are allowed.'
            )
        file.seek(0)
        return file

    def validate_upi_id(self, value):
        cleaned = (value or '').strip()
        if cleaned and '@' not in cleaned:
            raise serializers.ValidationError(
                'Enter a valid UPI ID containing @.'
            )
        return cleaned

    def validate_gst_number(self, value):
        cleaned = (value or '').strip().upper()
        if cleaned and not GST_REGEX.match(cleaned):
            raise serializers.ValidationError(
                'Enter a valid 15-character GST number.'
            )
        return cleaned

    def validate(self, attrs):
        password = attrs.get('password', '')
        confirm_password = attrs.get('confirm_password', '')

        if password != confirm_password:
            raise serializers.ValidationError(
                {'confirm_password': ['Passwords do not match.']}
            )

        name_parts = attrs['full_name'].split(None, 1)
        temp_user = User(
            username=attrs['mobile_number'],
            first_name=name_parts[0],
            last_name=name_parts[1] if len(name_parts) > 1 else '',
            email=attrs.get('email', ''),
        )
        try:
            validate_password(password, user=temp_user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError({'password': list(exc.messages)})

        if not attrs.get('delivery_available') and not attrs.get('pickup_available'):
            raise serializers.ValidationError(
                {
                    'delivery_available': [
                        'At least one of delivery or pickup must be available.'
                    ]
                }
            )

        return attrs

    def create(self, validated_data):
        full_name = validated_data['full_name']
        name_parts = full_name.split(None, 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''

        with transaction.atomic():
            user = User.objects.create_user(
                username=validated_data['mobile_number'],
                email=validated_data.get('email', ''),
                password=validated_data['password'],
                first_name=first_name,
                last_name=last_name,
            )

            OwnerProfile.objects.create(
                user=user,
                mobile_number=validated_data['mobile_number'],
            )

            shop = Shop.objects.create(
                owner=user,
                name=validated_data['shop_name'],
                slug=generate_unique_shop_slug(validated_data['shop_name']),
                shop_category=validated_data['shop_category'],
                whatsapp_number=validated_data['shop_mobile_number'],
                address=validated_data['shop_address'],
                city=validated_data['city'],
                pin_code=validated_data['pin_code'],
                logo=validated_data.get('shop_logo'),
                upi_id=validated_data.get('upi_id', ''),
                delivery_available=validated_data['delivery_available'],
                pickup_available=validated_data['pickup_available'],
                gst_number=validated_data.get('gst_number', ''),
                is_open=True,
            )

            from platform_admin.models import SubscriptionPlan
            from platform_admin.subscriptions import (
                create_initial_subscription,
                ensure_default_plans,
            )

            ensure_default_plans()
            plan_id = validated_data.get('plan_id')
            selected_plan = None
            if plan_id:
                selected_plan = SubscriptionPlan.objects.filter(
                    pk=plan_id, is_active=True, is_published=True
                ).first()
            create_initial_subscription(
                shop=shop,
                owner=user,
                plan=selected_plan,
                billing_cycle=validated_data.get('billing_cycle', 'monthly'),
            )

        return user, shop


def validate_uploaded_image(file):
    if not file:
        return None
    ext = os.path.splitext(file.name or '')[1].lower()
    if ext == '.svg' or getattr(file, 'content_type', '') == 'image/svg+xml':
        raise serializers.ValidationError(
            'SVG files are not allowed. Upload JPG, PNG, or WEBP.'
        )
    if ext not in ALLOWED_LOGO_EXTENSIONS:
        raise serializers.ValidationError(
            'Only JPG, JPEG, PNG, and WEBP images are allowed.'
        )
    if file.size > MAX_LOGO_SIZE_BYTES:
        raise serializers.ValidationError('Image must be 2 MB or smaller.')
    try:
        image = Image.open(file)
        image_format = (image.format or '').upper()
        image.verify()
    except (UnidentifiedImageError, OSError):
        raise serializers.ValidationError('Upload a valid image file.')
    if image_format not in ALLOWED_LOGO_FORMATS:
        raise serializers.ValidationError(
            'Only JPG, JPEG, PNG, and WEBP images are allowed.'
        )
    file.seek(0)
    return file


class ShopSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shop
        fields = (
            'name',
            'shop_category',
            'whatsapp_number',
            'address',
            'city',
            'pin_code',
            'logo',
            'upi_id',
            'upi_qr_code',
            'delivery_available',
            'pickup_available',
            'delivery_charge',
            'free_delivery_threshold',
            'gst_number',
            'is_open',
        )
        extra_kwargs = {
            'free_delivery_threshold': {'required': False, 'allow_null': True},
        }

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError(
                'Shop name must be at least 3 characters.'
            )
        return cleaned

    def validate_whatsapp_number(self, value):
        normalized = normalize_indian_mobile(value)
        if not normalized:
            raise serializers.ValidationError(
                'Enter a valid 10-digit Indian mobile number.'
            )
        qs = Shop.objects.filter(whatsapp_number=normalized)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'Another shop already uses this WhatsApp number.'
            )
        return normalized

    def validate_pin_code(self, value):
        cleaned = (value or '').strip()
        if cleaned and not re.fullmatch(r'[1-9]\d{5}', cleaned):
            raise serializers.ValidationError(
                'PIN code must be exactly 6 digits and cannot start with 0.'
            )
        return cleaned

    def validate_upi_id(self, value):
        cleaned = (value or '').strip()
        if cleaned and '@' not in cleaned:
            raise serializers.ValidationError(
                'Enter a valid UPI ID containing @.'
            )
        return cleaned

    def validate_gst_number(self, value):
        cleaned = (value or '').strip().upper()
        if cleaned and not GST_REGEX.match(cleaned):
            raise serializers.ValidationError(
                'Enter a valid 15-character GST number.'
            )
        return cleaned

    def validate_logo(self, file):
        return validate_uploaded_image(file)

    def validate_upi_qr_code(self, file):
        return validate_uploaded_image(file)

    def validate_delivery_charge(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError('Delivery charge cannot be negative.')
        return value

    def validate_free_delivery_threshold(self, value):
        if value is not None and value < 0:
            raise serializers.ValidationError(
                'Free delivery threshold cannot be negative.'
            )
        return value

    def validate(self, attrs):
        delivery = attrs.get(
            'delivery_available',
            self.instance.delivery_available if self.instance else False,
        )
        pickup = attrs.get(
            'pickup_available',
            self.instance.pickup_available if self.instance else True,
        )
        if not delivery and not pickup:
            raise serializers.ValidationError(
                {
                    'delivery_available': [
                        'At least one of delivery or pickup must be enabled.'
                    ]
                }
            )
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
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
