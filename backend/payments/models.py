import uuid
from django.db import models


class GatewayConfig(models.Model):
    class Provider(models.TextChoices):
        SSLCOMMERZ='SSLCOMMERZ','SSLCommerz'
        AAMARPAY='AAMARPAY','aamarPay'
    class Mode(models.TextChoices):
        SANDBOX='SANDBOX','Sandbox'
        LIVE='LIVE','Live'
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    store=models.ForeignKey('core.Store',on_delete=models.CASCADE,related_name='payment_gateways')
    provider=models.CharField(max_length=20,choices=Provider.choices)
    mode=models.CharField(max_length=10,choices=Mode.choices,default=Mode.SANDBOX)
    merchant_id=models.CharField(max_length=120,blank=True,help_text='Store ID. Secret stays in server environment, never in database or repo.')
    secret_env_var=models.CharField(max_length=80,default='SSLCOMMERZ_STORE_PASSWD')
    is_enabled=models.BooleanField(default=False)
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)
    class Meta:
        constraints=[models.UniqueConstraint(fields=['store','provider'],name='uniq_gateway_per_store')]
    def __str__(self): return f'{self.provider} ({self.mode})'


class PaymentTransaction(models.Model):
    class Status(models.TextChoices):
        INITIATED='INITIATED','Initiated'
        PENDING='PENDING','Pending'
        PAID='PAID','Paid'
        FAILED='FAILED','Failed'
        CANCELLED='CANCELLED','Cancelled'
        REFUNDED='REFUNDED','Refunded'
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    order=models.ForeignKey('orders.Order',on_delete=models.CASCADE,related_name='payments')
    provider=models.CharField(max_length=20)
    tran_id=models.CharField(max_length=60,unique=True)
    amount_paisa=models.PositiveBigIntegerField()
    currency=models.CharField(max_length=3,default='BDT')
    status=models.CharField(max_length=12,choices=Status.choices,default=Status.INITIATED)
    gateway_session_key=models.CharField(max_length=120,blank=True)
    gateway_val_id=models.CharField(max_length=120,blank=True)
    payment_url=models.URLField(blank=True)
    raw_response=models.JSONField(default=dict,blank=True)
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)
    class Meta: ordering=['-created_at']


class PaymentEvent(models.Model):
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    transaction=models.ForeignKey(PaymentTransaction,null=True,blank=True,on_delete=models.SET_NULL,related_name='events')
    provider=models.CharField(max_length=20)
    event_type=models.CharField(max_length=40)
    payload=models.JSONField(default=dict,blank=True)
    created_at=models.DateTimeField(auto_now_add=True)
    class Meta: ordering=['-created_at']
