import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from core.models import Store
@pytest.mark.django_db
def test_create_product_and_dashboard():
    Store.objects.create(name='Demo',slug='demo',is_active=True)
    U=get_user_model();u=U.objects.create_user(email='o@example.com',password='test-pass-123',role='OWNER')
    c=APIClient();c.force_authenticate(u)
    r=c.post('/api/v1/staff/products/',{'name':'New Dress','category':'Dresses','brand':'Demo','kind':'FASHION','price_bdt':1999,'stock':7,'sku':'NEW-1'},format='json')
    assert r.status_code==201 and r.data['variants'][0]['price_paisa']==199900
    r=c.get('/api/v1/staff/dashboard/');assert r.status_code==200 and r.data['products']==1
    r=c.post('/api/v1/staff/coupons/',{'code':'EID15','kind':'PERCENT','value':15},format='json');assert r.status_code==201

@pytest.mark.django_db
def test_update_product():
    from catalog.models import Product
    store=Store.objects.create(name='Demo',slug='demo2',is_active=True)
    U=get_user_model();u=U.objects.create_user(email='e@example.com',password='test-pass-123',role='OWNER')
    c=APIClient();c.force_authenticate(u)
    c.post('/api/v1/staff/products/',{'name':'Old','category':'Dresses','price_bdt':100,'stock':2,'sku':'OLD-1'},format='json')
    r=c.patch('/api/v1/staff/products/old/',{'name':'New Name','price_bdt':250,'status':'DRAFT'},format='json')
    assert r.status_code==200 and r.data['name']=='New Name' and r.data['status']=='DRAFT'

@pytest.mark.django_db
def test_variants_archive():
    Store.objects.create(name='Demo',slug='demo3',is_active=True)
    U=get_user_model();u=U.objects.create_user(email='v@example.com',password='test-pass-123',role='OWNER')
    c=APIClient();c.force_authenticate(u)
    r=c.post('/api/v1/staff/products/',{'name':'Shirt','category':'Fashion','price_bdt':100,'sku':'S-M','variants':[{'sku':'S-L','name':'Large','size':'L','color':'Blue','price_bdt':120,'stock':3}]},format='json')
    assert r.status_code==201 and len(r.data['variants'])==2
    r=c.post('/api/v1/staff/products/shirt/archive/');assert r.data['status']=='ARCHIVED'


@pytest.mark.django_db
def test_brands_and_category_edit():
    Store.objects.create(name='Demo', slug='demo4', is_active=True)
    U = get_user_model(); u = U.objects.create_user(email='b@example.com', password='test-pass-123', role='OWNER')
    c = APIClient(); c.force_authenticate(u)
    r = c.post('/api/v1/staff/brands/', {'name': 'Aarong'}, format='json')
    assert r.status_code == 201 and r.data['slug'] == 'aarong'
    c.post('/api/v1/staff/categories/', {'name': 'Dresses'}, format='json')
    r = c.patch('/api/v1/staff/categories/dresses/', {'name': 'Women Dresses'}, format='json')
    assert r.status_code == 200 and r.data['name'] == 'Women Dresses'
    r = c.delete('/api/v1/staff/categories/dresses/')
    assert r.status_code == 204
    r = c.delete('/api/v1/staff/brands/aarong/')
    assert r.status_code == 204
