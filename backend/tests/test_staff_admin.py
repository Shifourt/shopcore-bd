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
