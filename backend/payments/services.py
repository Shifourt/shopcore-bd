import secrets
from decimal import Decimal, InvalidOperation
from django.db import transaction
from orders.models import OrderStatusHistory
from . import sslcommerz
from .models import GatewayConfig, PaymentEvent, PaymentTransaction


def start_sslcommerz_payment(order):
    config=GatewayConfig.objects.get(store=order.store,provider='SSLCOMMERZ',is_enabled=True)
    tran_id=order.order_number+'-'+secrets.token_hex(3).upper()
    txn=PaymentTransaction.objects.create(order=order,provider='SSLCOMMERZ',tran_id=tran_id,amount_paisa=order.total_paisa)
    response=sslcommerz.initiate_payment(config,order,tran_id)
    txn.raw_response=response; txn.gateway_session_key=response.get('sessionkey',''); txn.payment_url=response.get('GatewayPageURL','')
    txn.status='PENDING' if txn.payment_url else 'FAILED'; txn.save()
    PaymentEvent.objects.create(transaction=txn,provider='SSLCOMMERZ',event_type='INITIATE',payload=response)
    return txn


@transaction.atomic
def handle_sslcommerz_callback(payload,event_type='CALLBACK'):
    tran_id=payload.get('tran_id','')
    txn=PaymentTransaction.objects.select_related('order').filter(tran_id=tran_id).first()
    PaymentEvent.objects.create(transaction=txn,provider='SSLCOMMERZ',event_type=event_type,payload=dict(payload))
    if txn is None: return None
    if txn.status=='PAID': return txn
    val_id=payload.get('val_id','')
    if not val_id:
        txn.status='FAILED' if event_type in ('FAIL','CANCEL') else txn.status; txn.save(update_fields=['status','updated_at']); return txn
    config=GatewayConfig.objects.get(store=txn.order.store,provider='SSLCOMMERZ')
    result=sslcommerz.validate_payment(config,val_id)
    PaymentEvent.objects.create(transaction=txn,provider='SSLCOMMERZ',event_type='VALIDATION',payload=result)
    try: amount_paisa=int(Decimal(str(result.get('amount','0')))*100)
    except InvalidOperation: amount_paisa=-1
    valid=result.get('status') in ('VALID','VALIDATED') and result.get('tran_id')==txn.tran_id and amount_paisa==txn.amount_paisa and result.get('currency','BDT')=='BDT'
    txn.gateway_val_id=val_id; txn.raw_response=result
    if valid:
        txn.status='PAID'; txn.save()
        order=txn.order; order.payment_status='PAID'; order.status='CONFIRMED'; order.save(update_fields=['payment_status','status','updated_at'])
        OrderStatusHistory.objects.create(order=order,from_status='PENDING',to_status='CONFIRMED',note='Online payment validated')
    else:
        txn.status='FAILED'; txn.save()
    return txn
