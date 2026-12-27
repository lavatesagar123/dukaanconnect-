from django.db import IntegrityError, transaction
from django.db.models import Count, Exists, OuterRef, Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from platform_admin.permissions import IsSuperAdmin
from platform_admin.views import log_admin_action
from .models import FeatureRequest, FeatureStatusHistory, FeatureVote
from .serializers import (
    AdminFeatureRequestSerializer,
    AdminFeatureUpdateSerializer,
    CommunityFeatureRequestSerializer,
    FeatureRequestCreateSerializer,
    OwnerFeatureRequestSerializer,
)


def _with_vote_annotations(qs, user):
    user_vote = FeatureVote.objects.filter(
        feature_request=OuterRef('pk'), user=user
    )
    return qs.annotate(
        vote_count=Count('votes', distinct=True),
        has_voted=Exists(user_vote),
    )


class FeatureRequestCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = FeatureRequestCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        shop = request.user.shops.first()
        feature = serializer.save(
            owner=request.user,
            shop=shop,
            status='pending_review',
            is_public=False,
        )
        FeatureStatusHistory.objects.create(
            feature_request=feature,
            changed_by=request.user,
            previous_status='',
            new_status='pending_review',
            note='Feature request submitted.',
        )

        annotated = _with_vote_annotations(
            FeatureRequest.objects.prefetch_related('status_history').filter(
                pk=feature.pk
            ),
            request.user,
        ).first()
        return Response(
            OwnerFeatureRequestSerializer(annotated).data,
            status=status.HTTP_201_CREATED,
        )


class MyFeatureRequestsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = _with_vote_annotations(
            FeatureRequest.objects.prefetch_related('status_history').filter(
                owner=request.user
            ),
            request.user,
        ).order_by('-created_at')
        return Response(OwnerFeatureRequestSerializer(qs, many=True).data)


class CommunityFeatureBoardView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        sort = (request.query_params.get('sort') or 'popular').strip()
        category = (request.query_params.get('category') or '').strip()

        qs = _with_vote_annotations(
            FeatureRequest.objects.filter(is_public=True).exclude(
                status='rejected'
            ),
            request.user,
        )
        if category:
            qs = qs.filter(category=category)

        if sort == 'newest':
            qs = qs.order_by('-created_at')
        else:
            qs = qs.order_by('-vote_count', '-created_at')

        return Response(CommunityFeatureRequestSerializer(qs, many=True).data)


class FeatureVoteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        feature = get_object_or_404(FeatureRequest, pk=pk)
        if not feature.is_public or feature.status == 'rejected':
            return Response(
                {'detail': 'Voting is only allowed on approved community requests.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            with transaction.atomic():
                FeatureVote.objects.get_or_create(
                    feature_request=feature, user=request.user
                )
        except IntegrityError:
            # Concurrent duplicate vote — idempotently return current state
            pass

        vote_count = feature.votes.count()
        return Response(
            {'id': feature.id, 'vote_count': vote_count, 'has_voted': True},
            status=status.HTTP_200_OK,
        )

    def delete(self, request, pk):
        feature = get_object_or_404(FeatureRequest, pk=pk)
        FeatureVote.objects.filter(
            feature_request=feature, user=request.user
        ).delete()
        vote_count = feature.votes.count()
        return Response(
            {'id': feature.id, 'vote_count': vote_count, 'has_voted': False},
            status=status.HTTP_200_OK,
        )


class AdminFeatureRequestListView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        search = (request.query_params.get('search') or '').strip()
        status_filter = (request.query_params.get('status') or '').strip()
        category = (request.query_params.get('category') or '').strip()
        sort = (request.query_params.get('sort') or 'popular').strip()

        qs = (
            FeatureRequest.objects.select_related('shop', 'owner')
            .prefetch_related('status_history')
            .annotate(vote_count=Count('votes', distinct=True))
        )

        if search:
            qs = qs.filter(
                Q(title__icontains=search)
                | Q(description__icontains=search)
                | Q(shop__name__icontains=search)
                | Q(owner__username__icontains=search)
                | Q(owner__email__icontains=search)
            )
        if status_filter:
            qs = qs.filter(status=status_filter)
        if category:
            qs = qs.filter(category=category)

        if sort == 'newest':
            qs = qs.order_by('-created_at')
        else:
            qs = qs.order_by('-vote_count', '-created_at')

        return Response(AdminFeatureRequestSerializer(qs, many=True).data)


class AdminFeatureRequestDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk):
        feature = get_object_or_404(FeatureRequest, pk=pk)
        previous_status = feature.status

        serializer = AdminFeatureUpdateSerializer(
            feature, data=request.data, partial=True
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        feature = serializer.save()

        if feature.status != previous_status:
            FeatureStatusHistory.objects.create(
                feature_request=feature,
                changed_by=request.user,
                previous_status=previous_status,
                new_status=feature.status,
                note=(feature.admin_response or '').strip(),
            )

        log_admin_action(
            request.user,
            'update_feature_request',
            'feature_request',
            feature.id,
            (
                f'Feature "{feature.title}": {previous_status} -> {feature.status}, '
                f'public={feature.is_public}'
            ),
        )

        annotated = (
            FeatureRequest.objects.select_related('shop', 'owner')
            .prefetch_related('status_history')
            .annotate(vote_count=Count('votes', distinct=True))
            .get(pk=feature.pk)
        )
        return Response(AdminFeatureRequestSerializer(annotated).data)
