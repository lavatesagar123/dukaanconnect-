from django.contrib.auth import get_user_model
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import OwnerProfile
from accounts.utils import normalize_indian_mobile, strip_mobile_formatting
from shops.models import Shop
from .models import AdminAuditLog, ShopCategory, SubscriptionPlan
from .permissions import IsSuperAdmin
from .serializers import (
    AdminAuditLogSerializer,
    AdminChangePasswordSerializer,
    AdminProfileUpdateSerializer,
    AdminShopCategorySerializer,
    AdminShopUpdateSerializer,
    AdminSubscriptionPlanSerializer,
    serialize_admin_user,
)

User = get_user_model()


def log_admin_action(admin_user, action, target_type, target_id='', details=''):
    AdminAuditLog.objects.create(
        admin_user=admin_user,
        action=action,
        target_type=target_type,
        target_id=str(target_id),
        details=details,
    )


def ensure_default_categories():
    if not ShopCategory.objects.exists():
        for code, name in Shop.CATEGORY_CHOICES:
            ShopCategory.objects.get_or_create(code=code, defaults={'name': name})


class AdminLoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        identifier = str(request.data.get('identifier', '')).strip()
        password = request.data.get('password', '')

        if not identifier or not isinstance(password, str) or not password:
            return Response(
                {'detail': 'Username/email and password are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(username__iexact=identifier).first()
        if not user and '@' in identifier:
            user = User.objects.filter(email__iexact=identifier).first()
        if not user:
            candidates = []
            normalized = normalize_indian_mobile(identifier)
            stripped = strip_mobile_formatting(identifier)
            if normalized:
                candidates.append(normalized)
            if stripped and stripped not in candidates:
                candidates.append(stripped)
            if candidates:
                profile = (
                    OwnerProfile.objects.select_related('user')
                    .filter(mobile_number__in=candidates)
                    .first()
                )
                if profile:
                    user = profile.user

        if not user or not user.is_active or not user.check_password(password):
            return Response(
                {'detail': 'Invalid admin credentials.'},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_superuser:
            return Response(
                {'detail': 'Super Admin privileges are required.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(user)
        log_admin_action(user, 'admin_login', 'user', user.id, 'Super Admin logged in')
        return Response(
            {
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'admin': serialize_admin_user(user),
            },
            status=status.HTTP_200_OK,
        )


class AdminMeView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        return Response({'admin': serialize_admin_user(request.user)})


class AdminDashboardView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        total_shops = Shop.objects.count()
        active_shops = Shop.objects.filter(
            approval_status='approved', is_published=True
        ).count()
        pending_shops = Shop.objects.filter(approval_status='pending').count()
        suspended_shops = Shop.objects.filter(approval_status='suspended').count()
        registered_owners = User.objects.filter(is_superuser=False).count()

        recent_logs = AdminAuditLogSerializer(
            AdminAuditLog.objects.select_related('admin_user')[:8], many=True
        ).data

        return Response(
            {
                'stats': {
                    'total_shops': total_shops,
                    'active_shops': active_shops,
                    'pending_shops': pending_shops,
                    'suspended_shops': suspended_shops,
                    'registered_owners': registered_owners,
                },
                'recent_logs': recent_logs,
            }
        )


class AdminShopListView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        search = (request.query_params.get('search') or '').strip()
        approval_status = (request.query_params.get('status') or '').strip()

        qs = (
            Shop.objects.select_related('owner')
            .annotate(
                product_count=Count('products', distinct=True),
            )
            .order_by('-created_at')
        )

        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(slug__icontains=search)
                | Q(city__icontains=search)
                | Q(owner__username__icontains=search)
                | Q(whatsapp_number__icontains=search)
            )
        if approval_status in ('pending', 'approved', 'suspended'):
            qs = qs.filter(approval_status=approval_status)

        data = [
            {
                'id': s.id,
                'name': s.name,
                'slug': s.slug,
                'shop_category': s.shop_category,
                'shop_category_display': s.get_shop_category_display(),
                'owner_name': f'{s.owner.first_name} {s.owner.last_name}'.strip()
                or s.owner.username,
                'owner_email': s.owner.email,
                'whatsapp_number': s.whatsapp_number,
                'city': s.city,
                'is_open': s.is_open,
                'is_published': s.is_published,
                'approval_status': s.approval_status,
                'approval_status_display': s.get_approval_status_display(),
                'product_count': s.product_count,
                'created_at': s.created_at,
            }
            for s in qs
        ]
        return Response(data)


class AdminShopDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk):
        shop = get_object_or_404(Shop, pk=pk)
        serializer = AdminShopUpdateSerializer(shop, data=request.data, partial=True)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        previous_status = shop.approval_status
        shop = serializer.save()

        details = (
            f'Shop "{shop.name}": status {previous_status} -> {shop.approval_status}, '
            f'published={shop.is_published}, open={shop.is_open}'
        )
        log_admin_action(
            request.user, 'update_shop_status', 'shop', shop.id, details
        )
        return Response(
            {
                'id': shop.id,
                'name': shop.name,
                'approval_status': shop.approval_status,
                'approval_status_display': shop.get_approval_status_display(),
                'is_published': shop.is_published,
                'is_open': shop.is_open,
            }
        )


class AdminOwnerListView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        search = (request.query_params.get('search') or '').strip()
        qs = (
            User.objects.filter(is_superuser=False)
            .select_related('profile')
            .prefetch_related('shops')
            .order_by('-date_joined')
        )
        if search:
            qs = qs.filter(
                Q(username__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(email__icontains=search)
                | Q(profile__mobile_number__icontains=search)
            )

        data = []
        for u in qs:
            shop = u.shops.first()
            profile = getattr(u, 'profile', None)
            data.append(
                {
                    'id': u.id,
                    'username': u.username,
                    'full_name': f'{u.first_name} {u.last_name}'.strip()
                    or u.username,
                    'email': u.email,
                    'mobile_number': profile.mobile_number if profile else '',
                    'is_active': u.is_active,
                    'shop_name': shop.name if shop else '',
                    'shop_slug': shop.slug if shop else '',
                    'shop_status': shop.approval_status if shop else '',
                    'date_joined': u.date_joined,
                }
            )
        return Response(data)


class AdminOwnerDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk):
        owner = get_object_or_404(User, pk=pk, is_superuser=False)
        is_active = request.data.get('is_active')
        if not isinstance(is_active, bool):
            return Response(
                {'is_active': ['Boolean value required.']},
                status=status.HTTP_400_BAD_REQUEST,
            )
        owner.is_active = is_active
        owner.save(update_fields=['is_active'])
        action = 'activate_owner' if is_active else 'deactivate_owner'
        log_admin_action(
            request.user,
            action,
            'owner',
            owner.id,
            f'Owner "{owner.username}" set is_active={is_active}',
        )
        return Response({'id': owner.id, 'is_active': owner.is_active})


class AdminCategoryListCreateView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        ensure_default_categories()
        categories = ShopCategory.objects.all()
        return Response(AdminShopCategorySerializer(categories, many=True).data)

    def post(self, request):
        serializer = AdminShopCategorySerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        category = serializer.save()
        log_admin_action(
            request.user,
            'create_category',
            'category',
            category.id,
            f'Created category "{category.name}" ({category.code})',
        )
        return Response(
            AdminShopCategorySerializer(category).data,
            status=status.HTTP_201_CREATED,
        )


class AdminCategoryDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk):
        category = get_object_or_404(ShopCategory, pk=pk)
        serializer = AdminShopCategorySerializer(
            category, data=request.data, partial=True
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        category = serializer.save()
        log_admin_action(
            request.user,
            'update_category',
            'category',
            category.id,
            f'Updated category "{category.name}" (active={category.is_active})',
        )
        return Response(AdminShopCategorySerializer(category).data)


class AdminSubscriptionListCreateView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        from .subscriptions import ensure_default_plans
        ensure_default_plans()
        plans = SubscriptionPlan.objects.all()
        return Response(AdminSubscriptionPlanSerializer(plans, many=True).data)

    def post(self, request):
        serializer = AdminSubscriptionPlanSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        plan = serializer.save()
        log_admin_action(
            request.user,
            'create_plan',
            'subscription_plan',
            plan.id,
            f'Created plan "{plan.name}" (₹{plan.monthly_price}/mo)',
        )
        return Response(
            AdminSubscriptionPlanSerializer(plan).data,
            status=status.HTTP_201_CREATED,
        )


class AdminSubscriptionDetailView(APIView):
    permission_classes = [IsSuperAdmin]

    def patch(self, request, pk):
        plan = get_object_or_404(SubscriptionPlan, pk=pk)
        serializer = AdminSubscriptionPlanSerializer(
            plan, data=request.data, partial=True
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        plan = serializer.save()
        log_admin_action(
            request.user,
            'update_plan',
            'subscription_plan',
            plan.id,
            f'Updated plan "{plan.name}" (active={plan.is_active})',
        )
        return Response(AdminSubscriptionPlanSerializer(plan).data)


class AdminSettingsView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        return Response({'admin': serialize_admin_user(request.user)})

    def patch(self, request):
        serializer = AdminProfileUpdateSerializer(
            request.user, data=request.data, partial=True
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        user = serializer.save()
        log_admin_action(
            user, 'update_admin_profile', 'user', user.id, 'Updated admin profile'
        )
        return Response({'admin': serialize_admin_user(user)})


class AdminChangePasswordView(APIView):
    permission_classes = [IsSuperAdmin]

    def post(self, request):
        serializer = AdminChangePasswordSerializer(
            data=request.data, context={'request': request}
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password'])
        log_admin_action(
            request.user,
            'change_admin_password',
            'user',
            request.user.id,
            'Changed admin password',
        )
        return Response({'detail': 'Password updated successfully.'})


class AdminAuditLogListView(APIView):
    permission_classes = [IsSuperAdmin]

    def get(self, request):
        logs = AdminAuditLog.objects.select_related('admin_user')[:50]
        return Response(AdminAuditLogSerializer(logs, many=True).data)
