from django.db.models import Q
from rest_framework import generics
from rest_framework.permissions import AllowAny
from .models import Brand, Category, Product
from .serializers import BrandSerializer, CategorySerializer, ProductListSerializer


class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = [AllowAny]
    queryset = Category.objects.filter(is_active=True)


class BrandListView(generics.ListAPIView):
    serializer_class = BrandSerializer
    permission_classes = [AllowAny]
    queryset = Brand.objects.filter(is_active=True)


class ProductListView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        qs = Product.objects.filter(status=Product.Status.ACTIVE).select_related('category', 'brand').prefetch_related('variants', 'images')
        q = self.request.query_params.get('q', '').strip()
        category = self.request.query_params.get('category', '').strip()
        kind = self.request.query_params.get('kind', '').strip().upper()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(description__icontains=q) | Q(brand__name__icontains=q))
        if category:
            qs = qs.filter(category__slug=category)
        if kind:
            qs = qs.filter(kind=kind)
        return qs


class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [AllowAny]
    lookup_field = 'slug'
    queryset = Product.objects.filter(status=Product.Status.ACTIVE).select_related('category', 'brand').prefetch_related('variants', 'images')
