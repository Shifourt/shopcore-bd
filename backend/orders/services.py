import secrets
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError
from catalog.models import ProductVariant
from core.models import Store
from inventory.models import StockMovement
from inventory.services import sellable_batches
from .models import Coupon, Order, OrderItem, OrderStatusHistory, ShippingZone


def _shipping(store, district, subtotal):
    zones = ShippingZone.objects.filter(store=store, is_active=True)
    zone = next((z for z in zones if district.lower() in [d.lower() for d in z.districts]), None)
    if zone is None:
        zone = zones.filter(districts=[]).first() or zones.first()
    if zone is None:
        return 0
    if zone.free_above_paisa and subtotal >= zone.free_above_paisa:
        return 0
    return zone.charge_paisa


def _discount(store, code, subtotal):
    if not code:
        return 0, None
    coupon = Coupon.objects.filter(store=store, code__iexact=code, is_active=True).first()
    now = timezone.now()
    if not coupon or subtotal < coupon.min_subtotal_paisa or (coupon.starts_at and now < coupon.starts_at) or (coupon.ends_at and now > coupon.ends_at) or (coupon.usage_limit and coupon.used_count >= coupon.usage_limit):
        raise ValidationError({'coupon_code': 'Coupon is not valid.'})
    amount = subtotal * coupon.value // 100 if coupon.kind == Coupon.Kind.PERCENT else coupon.value
    if coupon.max_discount_paisa:
        amount = min(amount, coupon.max_discount_paisa)
    return min(amount, subtotal), coupon


@transaction.atomic
def create_cod_order(data):
    store = Store.objects.filter(is_active=True).order_by('created_at').first()
    if store is None:
        raise ValidationError('No active store.')
    key = data.get('idempotency_key', '')
    if key:
        existing = Order.objects.filter(store=store, idempotency_key=key).first()
        if existing:
            return existing, False
    lines = []
    subtotal = 0
    for item in data['items']:
        variant = ProductVariant.objects.select_related('product').filter(id=item['variant_id'], is_active=True, product__status='ACTIVE', product__store=store).first()
        if variant is None:
            raise ValidationError({'items': 'A product variant is unavailable.'})
        qty = item['quantity']
        batches = sellable_batches(variant)
        if sum(b.quantity_available for b in batches) < qty:
            raise ValidationError({'items': f'Not enough stock for {variant.sku}.'})
        lines.append((variant, qty, batches))
        subtotal += variant.price_paisa * qty
    discount, coupon = _discount(store, data.get('coupon_code', ''), subtotal)
    shipping = _shipping(store, data['district'], subtotal - discount)
    while True:
        number = 'SC-' + secrets.token_hex(3).upper()
        if not Order.objects.filter(store=store, order_number=number).exists():
            break
    order = Order.objects.create(store=store, order_number=number, customer_name=data['customer_name'], customer_phone=data['customer_phone'], customer_email=data.get('customer_email', ''), district=data['district'], address=data['address'], note=data.get('note', ''), subtotal_paisa=subtotal, discount_paisa=discount, shipping_paisa=shipping, total_paisa=subtotal - discount + shipping, coupon_code=coupon.code if coupon else '', idempotency_key=key, payment_method=data.get('payment_method','COD'))
    for variant, qty, batches in lines:
        OrderItem.objects.create(order=order, variant=variant, product_name=variant.product.name, variant_name=variant.name, sku=variant.sku, unit_price_paisa=variant.price_paisa, quantity=qty, line_total_paisa=variant.price_paisa * qty)
        remaining = qty
        for batch in batches:
            if remaining == 0:
                break
            take = min(batch.quantity_available, remaining)
            batch.quantity_reserved += take
            batch.save(update_fields=['quantity_reserved', 'updated_at'])
            StockMovement.objects.create(batch=batch, kind=StockMovement.Kind.RESERVE, quantity_delta=-take, reason=order.order_number)
            remaining -= take
    if coupon:
        coupon.used_count += 1
        coupon.save(update_fields=['used_count'])
    OrderStatusHistory.objects.create(order=order, to_status=Order.Status.PENDING, note='COD order placed')
    return order, True
