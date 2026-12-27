import os
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers

from .image_search import ImageSearchError, download_verified_image
from .models import Category, Product

ALLOWED_IMAGE_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.webp'}
ALLOWED_IMAGE_FORMATS = {'JPEG', 'PNG', 'WEBP'}
MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ('id', 'name', 'is_active', 'created_at')
        read_only_fields = ('id', 'created_at')

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError(
                'Category name must be at least 2 characters.'
            )
        return cleaned


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    remote_image_url = serializers.URLField(
        write_only=True, required=False, allow_blank=True, default=''
    )
    status = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = (
            'id',
            'name',
            'category',
            'category_name',
            'price',
            'stock',
            'unit',
            'image',
            'remote_image_url',
            'image_url',
            'is_active',
            'status',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'status', 'created_at', 'updated_at')
        extra_kwargs = {
            'image': {'write_only': True, 'required': False, 'allow_null': True},
        }

    def get_category_name(self, obj):
        return obj.category.name if obj.category else ''

    def get_image_url(self, obj):
        if not obj.image:
            return None
        request = self.context.get('request')
        url = obj.image.url
        return request.build_absolute_uri(url) if request else url

    def validate_name(self, value):
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise serializers.ValidationError(
                'Product name must be at least 2 characters.'
            )
        return cleaned

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError('Price cannot be negative.')
        return value

    def validate_category(self, category):
        if category is None:
            return None
        shop = self.context.get('shop')
        if shop and category.shop_id != shop.id:
            raise serializers.ValidationError('Invalid category for this shop.')
        return category

    def validate_image(self, file):
        if not file:
            return None
        ext = os.path.splitext(file.name or '')[1].lower()
        if ext == '.svg' or getattr(file, 'content_type', '') == 'image/svg+xml':
            raise serializers.ValidationError(
                'SVG files are not allowed. Upload JPG, PNG, or WEBP.'
            )
        if ext not in ALLOWED_IMAGE_EXTENSIONS:
            raise serializers.ValidationError(
                'Only JPG, JPEG, PNG, and WEBP images are allowed.'
            )
        if file.size > MAX_IMAGE_SIZE_BYTES:
            raise serializers.ValidationError(
                'Product image must be 2 MB or smaller.'
            )
        try:
            image = Image.open(file)
            image_format = (image.format or '').upper()
            image.verify()
        except (UnidentifiedImageError, OSError):
            raise serializers.ValidationError('Upload a valid image file.')
        if image_format not in ALLOWED_IMAGE_FORMATS:
            raise serializers.ValidationError(
                'Only JPG, JPEG, PNG, and WEBP images are allowed.'
            )
        file.seek(0)
        return file

    def _resolve_remote_image(self, validated_data):
        remote_url = (validated_data.pop('remote_image_url', '') or '').strip()
        if remote_url and not validated_data.get('image'):
            try:
                validated_data['image'] = download_verified_image(remote_url)
            except ImageSearchError as exc:
                raise serializers.ValidationError({'remote_image_url': [str(exc)]})

    def create(self, validated_data):
        self._resolve_remote_image(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        self._resolve_remote_image(validated_data)
        return super().update(instance, validated_data)
