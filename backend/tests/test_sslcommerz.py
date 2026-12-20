import pytest
from core.models import Store
from orders.models import Order
from payments import sslcommerz
from payments.models import GatewayConfig

@pytest.mark.django_db
def test_initiate_payload(monkeypatch):
    monkeypatch.setenv('SSLCOMMERZ_STORE_PASSWD','secret')
    s=Store.objects.create(name='Demo',slug='demo'); g=GatewayConfig.objects.create(store=s,provider='SSLCOMMERZ',merchant_id='testbox',is_enabled=True)
    o=Order.objects.create(store=s,order_number='SC-1',customer_name='Rafi',customer_phone='01',district='Dhaka',address='Dhaka',subtotal_paisa=100000,total_paisa=100000,payment_method='ONLINE')
    seen={}
    def fake(url,data): seen.update(url=url,data=data); return {'status':'SUCCESS','GatewayPageURL':'https://pay.example','sessionkey':'abc'}
    monkeypatch.setattr(sslcommerz,'_post',fake)
    out=sslcommerz.initiate_payment(g,o,'TXN1')
    assert out['GatewayPageURL']=='https://pay.example' and seen['data']['total_amount']=='1000' and seen['data']['tran_id']=='TXN1'
