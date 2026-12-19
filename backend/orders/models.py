import uuid
from django.db import models


class ShippingZone(models.Model):
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    store=models.ForeignKey('core.Store',on_delete=models.CASCADE,related_name='shipping_zones')
    name=models.CharField(max_length=120)
    districts=models.JSONField(default=list,blank=True)
    charge_paisa=models.PositiveBigIntegerField()
    free_above_paisa=models.PositiveBigIntegerField(null=True,blank=True)
    is_active=models.BooleanField(default=True)
    class Meta:
        constraints=[models.UniqueConstraint(fields=['store','name'],name='uniq_shipping_zone_per_store')]
    def __str__(self): return self.name


class Coupon(models.Model):
    class Kind(models.TextChoices):
        PERCENT='PERCENT','Percent'
        FIXED='FIXED','Fixed'
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    store=models.ForeignKey('core.Store',on_delete=models.CASCADE,related_name='coupons')
    code=models.CharField(max_length=40)
    kind=models.CharField(max_length=10,choices=Kind.choices,default=Kind.PERCENT)
    value=models.PositiveBigIntegerField(help_text='Percent 1-100 or fixed paisa')
    min_subtotal_paisa=models.PositiveBigIntegerField(default=0)
    max_discount_paisa=models.PositiveBigIntegerField(null=True,blank=True)
    usage_limit=models.PositiveIntegerField(null=True,blank=True)
    used_count=models.PositiveIntegerField(default=0)
    is_active=models.BooleanField(default=True)
    starts_at=models.DateTimeField(null=True,blank=True)
    ends_at=models.DateTimeField(null=True,blank=True)
    class Meta:
        constraints=[models.UniqueConstraint(fields=['store','code'],name='uniq_coupon_code_per_store')]
    def __str__(self): return self.code


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING='PENDING','Pending'
        CONFIRMED='CONFIRMED','Confirmed'
        PACKED='PACKED','Packed'
        SHIPPED='SHIPPED','Shipped'
        DELIVERED='DELIVERED','Delivered'
        CANCELLED='CANCELLED','Cancelled'
        RETURNED='RETURNED','Returned'
        PAID_OUT_OF_STOCK_REVIEW='PAID_OUT_OF_STOCK_REVIEW','Paid out of stock review'
    class PaymentMethod(models.TextChoices):
        COD='COD','Cash on delivery'
        ONLINE='ONLINE','Online'
    class PaymentStatus(models.TextChoices):
        UNPAID='UNPAID','Unpaid'
        PAID='PAID','Paid'
        REFUNDED='REFUNDED','Refunded'
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    store=models.ForeignKey('core.Store',on_delete=models.CASCADE,related_name='orders')
    order_number=models.CharField(max_length=30)
    customer_name=models.CharField(max_length=160)
    customer_phone=models.CharField(max_length=30)
    customer_email=models.EmailField(blank=True)
    district=models.CharField(max_length=80)
    address=models.TextField()
    note=models.TextField(blank=True)
    status=models.CharField(max_length=30,choices=Status.choices,default=Status.PENDING)
    payment_method=models.CharField(max_length=10,choices=PaymentMethod.choices,default=PaymentMethod.COD)
    payment_status=models.CharField(max_length=10,choices=PaymentStatus.choices,default=PaymentStatus.UNPAID)
    subtotal_paisa=models.PositiveBigIntegerField()
    discount_paisa=models.PositiveBigIntegerField(default=0)
    shipping_paisa=models.PositiveBigIntegerField(default=0)
    total_paisa=models.PositiveBigIntegerField()
    coupon_code=models.CharField(max_length=40,blank=True)
    idempotency_key=models.CharField(max_length=100,blank=True)
    created_at=models.DateTimeField(auto_now_add=True)
    updated_at=models.DateTimeField(auto_now=True)
    class Meta:
        ordering=['-created_at']
        constraints=[models.UniqueConstraint(fields=['store','order_number'],name='uniq_order_number_per_store'),models.UniqueConstraint(fields=['store','idempotency_key'],condition=~models.Q(idempotency_key=''),name='uniq_order_idempotency_per_store')]
    def __str__(self): return self.order_number


class OrderItem(models.Model):
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    order=models.ForeignKey(Order,on_delete=models.CASCADE,related_name='items')
    variant=models.ForeignKey('catalog.ProductVariant',null=True,blank=True,on_delete=models.SET_NULL,related_name='order_items')
    product_name=models.CharField(max_length=240)
    variant_name=models.CharField(max_length=200,blank=True)
    sku=models.CharField(max_length=80)
    unit_price_paisa=models.PositiveBigIntegerField()
    quantity=models.PositiveIntegerField()
    line_total_paisa=models.PositiveBigIntegerField()


class OrderStatusHistory(models.Model):
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    order=models.ForeignKey(Order,on_delete=models.CASCADE,related_name='history')
    from_status=models.CharField(max_length=30,blank=True)
    to_status=models.CharField(max_length=30)
    note=models.CharField(max_length=240,blank=True)
    created_at=models.DateTimeField(auto_now_add=True)
    class Meta: ordering=['created_at']
