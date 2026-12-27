from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .image_search import ImageSearchError, search_product_images
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer


def get_owner_shop(user):
    return user.shops.first()


class CategoryListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        shop = get_owner_shop(request.user)
        if not shop:
            return Response([], status=status.HTTP_200_OK)
        categories = Category.objects.filter(shop=shop)
        return Response(CategorySerializer(categories, many=True).data)

    def post(self, request):
        shop = get_owner_shop(request.user)
        if not shop:
            return Response(
                {'detail': 'No shop is linked to this account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = CategorySerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        name = serializer.validated_data['name']
        existing = Category.objects.filter(shop=shop, name__iexact=name).first()
        if existing:
            return Response(
                {'name': ['Category with this name already exists.']},
                status=status.HTTP_400_BAD_REQUEST,
            )

        category = serializer.save(shop=shop)
        return Response(
            CategorySerializer(category).data,
            status=status.HTTP_201_CREATED,
        )


class ProductListCreateView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        shop = get_owner_shop(request.user)
        if not shop:
            return Response([], status=status.HTTP_200_OK)
        products = Product.objects.select_related('category').filter(shop=shop)
        serializer = ProductSerializer(
            products, many=True, context={'request': request, 'shop': shop}
        )
        return Response(serializer.data)

    def post(self, request):
        shop = get_owner_shop(request.user)
        if not shop:
            return Response(
                {'detail': 'No shop is linked to this account.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        from platform_admin.subscriptions import check_product_limit
        allowed, limit_message = check_product_limit(shop)
        if not allowed:
            return Response(
                {'detail': limit_message},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = ProductSerializer(
            data=request.data, context={'request': request, 'shop': shop}
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        product = serializer.save(shop=shop)
        return Response(
            ProductSerializer(
                product, context={'request': request, 'shop': shop}
            ).data,
            status=status.HTTP_201_CREATED,
        )


class ProductDetailView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, request, pk):
        shop = get_owner_shop(request.user)
        if not shop:
            return None, None
        product = get_object_or_404(
            Product.objects.select_related('category'), pk=pk, shop=shop
        )
        return product, shop

    def get(self, request, pk):
        product, shop = self.get_object(request, pk)
        if not shop:
            return Response(
                {'detail': 'Shop not found.'}, status=status.HTTP_404_NOT_FOUND
            )
        return Response(
            ProductSerializer(
                product, context={'request': request, 'shop': shop}
            ).data
        )

    def patch(self, request, pk):
        product, shop = self.get_object(request, pk)
        if not shop:
            return Response(
                {'detail': 'Shop not found.'}, status=status.HTTP_404_NOT_FOUND
            )
        serializer = ProductSerializer(
            product,
            data=request.data,
            partial=True,
            context={'request': request, 'shop': shop},
        )
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        product = serializer.save()
        return Response(
            ProductSerializer(
                product, context={'request': request, 'shop': shop}
            ).data
        )

    def delete(self, request, pk):
        product, shop = self.get_object(request, pk)
        if not shop:
            return Response(
                {'detail': 'Shop not found.'}, status=status.HTTP_404_NOT_FOUND
            )
        product.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductImageSearchView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        query = (request.query_params.get('q') or '').strip()
        page_raw = request.query_params.get('page', '1')
        try:
            page = max(1, int(page_raw))
        except (TypeError, ValueError):
            page = 1

        try:
            data = search_product_images(query, page=page)
        except ImageSearchError as exc:
            return Response(
                {'detail': str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response(data, status=status.HTTP_200_OK)
