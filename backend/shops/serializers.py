import re
from django.utils.text import slugify
from rest_framework import serializers

from accounts.serializers import validate_uploaded_image
from accounts.utils import normalize_indian_mobile
from .models import Shop


class MyStoreSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()
    public_url = serializers.SerializerMethodField()
    shop_mobile_number = serializers.CharField(source='whatsapp_number', read_only=True)

    class Meta:
        model = Shop
        fields = (
            'id',
            'name',
            'slug',
            'public_url',
            'shop_category',
            'description',
            'logo',
            'logo_url',
            'address',
            'city',
            'pin_code',
            'whatsapp_number',
            'shop_mobile_number',
            'delivery_available',
            'pickup_available',
            'delivery_charge',
            'free_delivery_threshold',
            'is_open',
            'is_published',
            'updated_at',
        )
        read_only_fields = ('id', 'public_url', 'shop_mobile_number', 'updated_at')
        extra_kwargs = {
            'logo': {'write_only': True, 'required': False, 'allow_null': True},
        }

    def get_logo_url(self, obj):
        if not obj.logo:
            return None
        request = self.context.get('request')
        url = obj.logo.url
        return request.build_absolute_uri(url) if request else url

    def get_public_url(self, obj):
        return f'/shop/{obj.slug}'

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError(
                'Shop name must be at least 3 characters.'
            )
        return cleaned

    def validate_slug(self, value):
        cleaned = slugify((value or '').strip())
        if len(cleaned) < 3:
            raise serializers.ValidationError(
                'Store URL slug must be at least 3 characters (letters, numbers, hyphens).'
            )
        if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', cleaned):
            raise serializers.ValidationError(
                'Store URL slug can contain only lowercase letters, numbers, and hyphens.'
            )
        qs = Shop.objects.filter(slug__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'This store URL is already taken. Please choose another one.'
            )
        return cleaned

    def validate_whatsapp_number(self, value):
        normalized = normalize_indian_mobile(value)
        if not normalized:
            raise serializers.ValidationError(
                'Enter a valid 10-digit Indian WhatsApp number.'
            )
        qs = Shop.objects.filter(whatsapp_number=normalized)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                'Another shop already uses this WhatsApp number.'
            )
        return normalized

    def validate_logo(self, file):
        return validate_uploaded_image(file)


class PublicStoreSerializer(serializers.ModelSerializer):
    logo_url = serializers.SerializerMethodField()
    upi_qr_code_url = serializers.SerializerMethodField()
    shop_category_display = serializers.CharField(
        source='get_shop_category_display', read_only=True
    )

    class Meta:
        model = Shop
        fields = (
            'id',
            'name',
            'slug',
            'shop_category',
            'shop_category_display',
            'description',
            'logo_url',
            'upi_id',
            'upi_qr_code_url',
            'address',
            'city',
            'pin_code',
            'whatsapp_number',
            'delivery_available',
            'pickup_available',
            'delivery_charge',
            'free_delivery_threshold',
            'is_open',
            'is_published',
        )

    def get_logo_url(self, obj):
        if not obj.logo:
            return None
        request = self.context.get('request')
        url = obj.logo.url
        return request.build_absolute_uri(url) if request else url

    def get_upi_qr_code_url(self, obj):
        if not obj.upi_qr_code:
            return None
        request = self.context.get('request')
        url = obj.upi_qr_code.url
        return request.build_absolute_uri(url) if request else url
