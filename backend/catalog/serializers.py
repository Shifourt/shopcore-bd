from rest_framework import serializers
from .models import Brand, Category, Product, ProductImage, ProductVariant


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ['id', 'parent', 'name', 'slug', 'description', 'sort_order']


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ['id', 'name', 'slug']


class VariantSerializer(serializers.ModelSerializer):
    price_bdt = serializers.SerializerMethodField()

    class Meta:
        model = ProductVariant
        fields = ['id', 'sku', 'name', 'options', 'price_paisa', 'price_bdt', 'compare_at_price_paisa', 'barcode']

    def get_price_bdt(self, obj):
        return f'{obj.price_paisa / 100:.2f}'


class ImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'variant', 'image_url', 'alt_text', 'sort_order']


class ProductListSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    brand = BrandSerializer(read_only=True)
    variants = VariantSerializer(many=True, read_only=True)
    images = ImageSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = ['id', 'name', 'slug', 'description', 'kind', 'status', 'attributes', 'is_returnable', 'category', 'brand', 'variants', 'images', 'created_at']
