from django.urls import path
from .views import (
    AdminFeatureRequestDetailView,
    AdminFeatureRequestListView,
    CommunityFeatureBoardView,
    FeatureRequestCreateView,
    FeatureVoteView,
    MyFeatureRequestsView,
)

urlpatterns = [
    path('', FeatureRequestCreateView.as_view(), name='feature-create'),
    path('mine/', MyFeatureRequestsView.as_view(), name='feature-mine'),
    path('community/', CommunityFeatureBoardView.as_view(), name='feature-community'),
    path('<int:pk>/vote/', FeatureVoteView.as_view(), name='feature-vote'),
    path('admin/', AdminFeatureRequestListView.as_view(), name='feature-admin-list'),
    path(
        'admin/<int:pk>/',
        AdminFeatureRequestDetailView.as_view(),
        name='feature-admin-detail',
    ),
]
