from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from products.models import Product
from .models import Shop
from .serializers import MyStoreSerializer, PublicStoreSerializer


class MyStoreView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        shop = request.user.shops.first()
        if not shop:
            return Response(
                {'detail': 'No shop is linked to this account.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response(
            MyStoreSerializer(shop, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request):
        shop = request.user.shops.first()
        if not shop:
            return Response(
                {'detail': 'No shop is linked to this account.'},
                status=status.HTTP_404_NOT_FOUND,
            )
        serializer = MyStoreSerializer(
            shop,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        shop = serializer.save()
        return Response(
            MyStoreSerializer(shop, context={'request': request}).data,
            status=status.HTTP_200_OK,
        )


class PublicStoreView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        shop = Shop.objects.filter(slug__iexact=slug).first()
        if not shop:
            return Response(
                {'detail': 'Store not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        is_owner_preview = (
            request.query_params.get('preview') == '1'
            and request.user.is_authenticated
            and shop.owner_id == request.user.id
        )

        if shop.approval_status == 'suspended' and not is_owner_preview:
            return Response(
                {'detail': 'This store is currently suspended.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        if not shop.is_published and not is_owner_preview:
            return Response(
                {'detail': 'This store is currently unpublished.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        products_qs = Product.objects.select_related('category').filter(
            shop=shop, is_active=True
        )
        products = [
            {
                'id': p.id,
                'name': p.name,
                'category_name': p.category.name if p.category else '',
                'price': p.price,
                'unit': p.unit,
                'stock': p.stock,
                'status': p.status,
                'image_url': (
                    request.build_absolute_uri(p.image.url) if p.image else None
                ),
            }
            for p in products_qs
        ]

        return Response(
            {
                'store': PublicStoreSerializer(
                    shop, context={'request': request}
                ).data,
                'products': products,
                'is_preview': bool(is_owner_preview and not shop.is_published),
            },
            status=status.HTTP_200_OK,
        )
