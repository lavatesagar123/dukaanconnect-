from django.urls import path
from .views import MyStoreView, PublicStoreView

urlpatterns = [
    path('my-store/', MyStoreView.as_view(), name='my-store'),
    path('public/<slug:slug>/', PublicStoreView.as_view(), name='public-store'),
]
