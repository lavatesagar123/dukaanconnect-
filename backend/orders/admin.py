from django.contrib import admin
from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        'order_code',
        'shop',
        'customer_name',
        'total_amount',
        'payment_method',
        'payment_status',
        'order_status',
        'created_at',
    )
    list_filter = ('order_status', 'payment_status', 'payment_method', 'shop')
    search_fields = ('order_code', 'customer_name', 'customer_phone')
    inlines = [OrderItemInline]
