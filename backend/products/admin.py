from django.contrib import admin
from .models import Category, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'shop', 'is_active', 'created_at')
    list_filter = ('is_active', 'shop')
    search_fields = ('name', 'shop__name')


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'shop', 'category', 'price', 'stock', 'is_active')
    list_filter = ('is_active', 'shop', 'category')
    search_fields = ('name', 'shop__name')
