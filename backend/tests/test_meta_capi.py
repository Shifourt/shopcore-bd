import pytest
from core.models import Store
from marketing.models import MetaConfig
from marketing.services import queue_purchase,send_event
from orders.models import Order,OrderItem
@pytest.mark.django_db
def test_purchase_hashed_and_sent(monkeypatch):
    s=Store.objects.create(name='Demo',slug='demo');MetaConfig.objects.create(store=s,pixel_id='123',is_enabled=True)
    o=Order.objects.create(store=s,order_number='SC-1',customer_name='Test User',customer_phone='01944733384',customer_email='a@example.com',district='Dhaka',address='Rampura',subtotal_paisa=131000,discount_paisa=0,shipping_paisa=0,total_paisa=131000)
    OrderItem.objects.create(order=o,product_name='Serum',sku='SERUM-30',unit_price_paisa=131000,quantity=1,line_total_paisa=131000)
    e=queue_purchase(o);assert e.payload['user_data']['em'][0]!='a@example.com';assert e.payload['custom_data']['value']==1310
    monkeypatch.setenv('META_CAPI_ACCESS_TOKEN','secret')
    monkeypatch.setattr('marketing.services._post',lambda url,data:{'events_received':1})
    assert send_event(e).status=='SENT'
