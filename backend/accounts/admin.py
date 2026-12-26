from django.contrib import admin
from .models import OwnerProfile


@admin.register(OwnerProfile)
class OwnerProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'mobile_number', 'created_at', 'updated_at')
    search_fields = ('user__username', 'user__email', 'mobile_number')
