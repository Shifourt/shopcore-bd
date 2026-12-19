import pytest
from core.models import Store
from catalog.models import Category, Product, ProductVariant


@pytest.mark.django_db
def test_product_api_list_search_detail(client):
    store = Store.objects.create(name='Demo', slug='demo')
    cat = Category.objects.create(store=store, name='Dresses', slug='dresses')
    p = Product.objects.create(store=store, category=cat, name='Summer Dress', slug='summer-dress', kind='FASHION', status='ACTIVE')
    ProductVariant.objects.create(product=p, sku='D1', price_paisa=149900, options={'size':'M'})
    Product.objects.create(store=store, name='Hidden', slug='hidden', status='DRAFT')
    r = client.get('/api/v1/products/?q=dress&category=dresses')
    assert r.status_code == 200
    data = r.json()
    items = data['results'] if isinstance(data, dict) and 'results' in data else data
    assert len(items) == 1 and items[0]['variants'][0]['price_bdt'] == '1499.00'
    assert client.get('/api/v1/products/summer-dress/').status_code == 200
    assert client.get('/api/v1/products/hidden/').status_code == 404
