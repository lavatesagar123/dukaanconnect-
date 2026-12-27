from django.conf import settings
from django.db import models
from shops.models import Shop


class FeatureRequest(models.Model):
    CATEGORY_CHOICES = [
        ('orders', 'Orders & Checkout'),
        ('products', 'Products & Inventory'),
        ('payments', 'Payments & UPI'),
        ('whatsapp', 'WhatsApp Integration'),
        ('storefront', 'Public Shop Page'),
        ('analytics', 'Dashboard & Analytics'),
        ('other', 'Other'),
    ]

    STATUS_CHOICES = [
        ('pending_review', 'Pending Review'),
        ('under_review', 'Under Review'),
        ('planned', 'Planned'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('rejected', 'Rejected'),
    ]

    shop = models.ForeignKey(
        Shop,
        on_delete=models.CASCADE,
        related_name='feature_requests',
        null=True,
        blank=True,
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='feature_requests',
    )
    title = models.CharField(max_length=150)
    category = models.CharField(
        max_length=30,
        choices=CATEGORY_CHOICES,
        default='other',
    )
    description = models.TextField()
    status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default='pending_review',
    )
    is_public = models.BooleanField(default=False)
    admin_response = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.title} ({self.get_status_display()})'


class FeatureVote(models.Model):
    feature_request = models.ForeignKey(
        FeatureRequest,
        on_delete=models.CASCADE,
        related_name='votes',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='feature_votes',
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('feature_request', 'user')

    def __str__(self):
        return f'Vote({self.user_id} -> {self.feature_request_id})'


class FeatureStatusHistory(models.Model):
    feature_request = models.ForeignKey(
        FeatureRequest,
        on_delete=models.CASCADE,
        related_name='status_history',
    )
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='feature_status_changes',
    )
    previous_status = models.CharField(max_length=24, blank=True)
    new_status = models.CharField(max_length=24)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.feature_request_id}: {self.previous_status} -> {self.new_status}'
