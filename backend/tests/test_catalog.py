import pytest
from django.db import IntegrityError
from core.models import Store
from catalog.models import Brand, Category, Product, ProductVariant


@pytest.mark.django_db
def test_catalog_product_with_variant():
    store = Store.objects.create(name='Demo', slug='demo')
    cat = Category.objects.create(store=store, name='Dresses', slug='dresses')
    brand = Brand.objects.create(store=store, name='Demo Brand', slug='demo-brand')
    product = Product.objects.create(store=store, category=cat, brand=brand, name='Summer Dress', slug='summer-dress', kind=Product.Kind.FASHION, status=Product.Status.ACTIVE, attributes={'fabric': 'cotton'})
    variant = ProductVariant.objects.create(product=product, sku='DRESS-M-RED', options={'size': 'M', 'color': 'Red'}, price_paisa=149900)
    assert variant.price_paisa == 149900
    assert product.variants.count() == 1


@pytest.mark.django_db
def test_product_slug_unique_per_store():
    store = Store.objects.create(name='Demo', slug='demo')
    Product.objects.create(store=store, name='A', slug='same')
    with pytest.raises(IntegrityError):
        Product.objects.create(store=store, name='B', slug='same')
