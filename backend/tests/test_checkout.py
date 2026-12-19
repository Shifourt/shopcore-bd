import pytest
from core.models import Store
from catalog.models import Product, ProductVariant
from inventory.models import InventoryBatch
from orders.models import Coupon, Order, ShippingZone


@pytest.mark.django_db
def test_cod_checkout_reserves_stock_and_is_idempotent(client):
    store=Store.objects.create(name='Demo',slug='demo')
    ShippingZone.objects.create(store=store,name='Dhaka',districts=['Dhaka'],charge_paisa=6000,free_above_paisa=200000)
    Coupon.objects.create(store=store,code='WELCOME10',kind='PERCENT',value=10)
    p=Product.objects.create(store=store,name='Dress',slug='dress',status='ACTIVE')
    v=ProductVariant.objects.create(product=p,sku='D-M',price_paisa=100000)
    batch=InventoryBatch.objects.create(variant=v,batch_code='B1',quantity_on_hand=5,status='ACTIVE')
    payload={'customer_name':'Rafi','customer_phone':'01700000000','district':'Dhaka','address':'Dhaka','coupon_code':'WELCOME10','idempotency_key':'test-1','items':[{'variant_id':str(v.id),'quantity':2}]}
    r=client.post('/api/v1/checkout/',payload,content_type='application/json')
    assert r.status_code==201, r.content
    data=r.json(); assert data['subtotal_paisa']==200000 and data['discount_paisa']==20000 and data['shipping_paisa']==6000 and data['total_paisa']==186000
    batch.refresh_from_db(); assert batch.quantity_reserved==2
    r2=client.post('/api/v1/checkout/',payload,content_type='application/json')
    assert r2.status_code==200 and Order.objects.count()==1
