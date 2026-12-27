from rest_framework import serializers
from .models import FeatureRequest, FeatureStatusHistory


class FeatureStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = FeatureStatusHistory
        fields = (
            'id',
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
        return f'{obj.changed_by.first_name} {obj.changed_by.last_name}'.strip() or obj.changed_by.username


class FeatureRequestCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = FeatureRequest
        fields = ('title', 'category', 'description')

    def validate_title(self, value):
        cleaned = value.strip()
        if len(cleaned) < 4:
            raise serializers.ValidationError('Title must be at least 4 characters.')
        return cleaned

    def validate_description(self, value):
        cleaned = value.strip()
        if len(cleaned) < 10:
            raise serializers.ValidationError(
                'Please provide a description of at least 10 characters.'
            )
        return cleaned


class OwnerFeatureRequestSerializer(serializers.ModelSerializer):
    """Used for the owner's own submitted requests (includes admin response & history)."""
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    vote_count = serializers.IntegerField(read_only=True)
    has_voted = serializers.BooleanField(read_only=True)
    status_history = FeatureStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = FeatureRequest
        fields = (
            'id',
            'title',
            'category',
            'category_display',
            'description',
            'status',
            'status_display',
            'is_public',
            'admin_response',
            'vote_count',
            'has_voted',
            'status_history',
            'created_at',
            'updated_at',
        )


class CommunityFeatureRequestSerializer(serializers.ModelSerializer):
    """
    Privacy-safe serializer for the community feature board.
    Never exposes submitter's shop name, owner name, email, or mobile number.
    """
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    vote_count = serializers.IntegerField(read_only=True)
    has_voted = serializers.BooleanField(read_only=True)

    class Meta:
        model = FeatureRequest
        fields = (
            'id',
            'title',
            'category',
            'category_display',
            'description',
            'status',
            'status_display',
            'admin_response',
            'vote_count',
            'has_voted',
            'created_at',
            'updated_at',
        )


class AdminFeatureRequestSerializer(serializers.ModelSerializer):
    category_display = serializers.CharField(source='get_category_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    vote_count = serializers.IntegerField(read_only=True)
    shop_name = serializers.SerializerMethodField()
    owner_name = serializers.SerializerMethodField()
    owner_email = serializers.CharField(source='owner.email', read_only=True)
    status_history = FeatureStatusHistorySerializer(many=True, read_only=True)

    class Meta:
        model = FeatureRequest
        fields = (
            'id',
            'title',
            'category',
            'category_display',
            'description',
            'status',
            'status_display',
            'is_public',
            'admin_response',
            'vote_count',
            'shop_name',
            'owner_name',
            'owner_email',
            'status_history',
            'created_at',
            'updated_at',
        )

    def get_shop_name(self, obj):
        return obj.shop.name if obj.shop else 'No shop'

    def get_owner_name(self, obj):
        return (
            f'{obj.owner.first_name} {obj.owner.last_name}'.strip()
            or obj.owner.username
        )


class AdminFeatureUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = FeatureRequest
        fields = ('status', 'is_public', 'admin_response')
