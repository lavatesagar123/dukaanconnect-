from django.contrib import admin
from .models import Shop


@admin.register(Shop)
class ShopAdmin(admin.ModelAdmin):
    list_display = (
        'name',
        'owner',
        'shop_category',
        'whatsapp_number',
        'city',
        'delivery_available',
        'pickup_available',
        'is_open',
    )
    list_filter = ('shop_category', 'is_open', 'delivery_available', 'pickup_available')
    search_fields = ('name', 'slug', 'whatsapp_number', 'city', 'owner__username')
    prepopulated_fields = {'slug': ('name',)}
