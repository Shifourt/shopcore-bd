import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from core.models import Store
from orders.models import Order
@pytest.mark.django_db
def test_staff_login_and_orders():
    U=get_user_model();U.objects.create_user(email='owner@example.com',password='test-pass-123',role='OWNER')
    s=Store.objects.create(name='Demo',slug='demo');Order.objects.create(store=s,order_number='SC-9',customer_name='Test',customer_phone='01',district='Dhaka',address='Rampura',subtotal_paisa=100,discount_paisa=0,shipping_paisa=0,total_paisa=100)
    c=APIClient();assert c.get('/api/v1/staff/orders/').status_code in (401,403)
    r=c.post('/api/v1/auth/staff-login/',{'email':'owner@example.com','password':'test-pass-123'},format='json');assert r.status_code==200
    c.credentials(HTTP_AUTHORIZATION='Token '+r.data['token']);r=c.get('/api/v1/staff/orders/');assert r.status_code==200 and r.data[0]['order_number']=='SC-9'
