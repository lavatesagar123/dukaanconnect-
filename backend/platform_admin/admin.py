from django.contrib import admin
from .models import (
    AdminAuditLog,
    PlatformSettings,
    ShopCategory,
    ShopSubscription,
    SubscriptionHistory,
    SubscriptionPayment,
    SubscriptionPlan,
)

admin.site.register(ShopCategory)
admin.site.register(PlatformSettings)
admin.site.register(SubscriptionPlan)
admin.site.register(ShopSubscription)
admin.site.register(SubscriptionPayment)
admin.site.register(SubscriptionHistory)
admin.site.register(AdminAuditLog)
