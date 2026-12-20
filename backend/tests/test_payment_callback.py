import pytest
from core.models import Store
from orders.models import Order
from payments import services
from payments.models import GatewayConfig, PaymentTransaction

@pytest.mark.django_db
def test_callback_validates_amount(monkeypatch):
    s=Store.objects.create(name='Demo',slug='demo'); GatewayConfig.objects.create(store=s,provider='SSLCOMMERZ',merchant_id='testbox',is_enabled=True)
    o=Order.objects.create(store=s,order_number='SC-2',customer_name='Rafi',customer_phone='01',district='Dhaka',address='Dhaka',subtotal_paisa=100000,total_paisa=100000,payment_method='ONLINE')
    txn=PaymentTransaction.objects.create(order=o,provider='SSLCOMMERZ',tran_id='TXN2',amount_paisa=100000,status='PENDING')
    monkeypatch.setattr(services.sslcommerz,'validate_payment',lambda config,val:{'status':'VALID','tran_id':'TXN2','amount':'1000.00','currency':'BDT'})
    out=services.handle_sslcommerz_callback({'tran_id':'TXN2','val_id':'VAL1'},'IPN')
    o.refresh_from_db(); assert out.status=='PAID' and o.payment_status=='PAID' and o.status=='CONFIRMED'
