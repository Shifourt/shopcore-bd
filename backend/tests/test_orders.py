import pytest
from core.models import Store
from orders.models import Order

@pytest.mark.django_db
def test_order_snapshot_totals():
    s=Store.objects.create(name='Demo',slug='demo')
    o=Order.objects.create(store=s,order_number='SC-1001',customer_name='Rafi',customer_phone='01',district='Dhaka',address='Dhaka',subtotal_paisa=149900,shipping_paisa=6000,total_paisa=155900)
    assert o.status=='PENDING' and o.payment_method=='COD' and o.total_paisa==155900
