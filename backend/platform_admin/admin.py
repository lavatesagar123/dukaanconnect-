from django.contrib import admin
from .models import AdminAuditLog, ShopCategory, SubscriptionPlan

admin.site.register(ShopCategory)
admin.site.register(SubscriptionPlan)
admin.site.register(AdminAuditLog)
