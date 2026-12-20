import pytest
from core.models import Store
from marketing.services import queue_order_notifications,send_notification
from orders.models import Order
@pytest.mark.django_db
def test_order_notifications():
    s=Store.objects.create(name='Demo',slug='demo')
    o=Order.objects.create(store=s,order_number='SC-2',customer_name='Test',customer_phone='01944733384',customer_email='a@example.com',district='Dhaka',address='Rampura',subtotal_paisa=1000,discount_paisa=0,shipping_paisa=0,total_paisa=1000)
    logs=queue_order_notifications(o);assert [l.channel for l in logs]==['SMS','EMAIL']
    assert send_notification(logs[0]).status=='SENT'
