from django.contrib import admin
from .models import FeatureRequest, FeatureStatusHistory, FeatureVote

admin.site.register(FeatureRequest)
admin.site.register(FeatureVote)
admin.site.register(FeatureStatusHistory)
