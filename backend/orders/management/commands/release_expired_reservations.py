from datetime import timedelta
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from inventory.models import InventoryBatch,StockMovement
from orders.models import Order,OrderStatusHistory
class Command(BaseCommand):
    help='Cancel stale unpaid online orders and release reserved stock'
    def add_arguments(self,p):p.add_argument('--minutes',type=int,default=15)
    def handle(self,*args,**o):
        cutoff=timezone.now()-timedelta(minutes=o['minutes']);count=0
        orders=Order.objects.filter(payment_method='ONLINE',payment_status='UNPAID',status='PENDING',created_at__lt=cutoff).prefetch_related('items__variant')
        for order in orders:
            with transaction.atomic():
                for item in order.items.all():
                    if not item.variant:continue
                    left=item.quantity
                    for b in InventoryBatch.objects.select_for_update().filter(variant=item.variant,quantity_reserved__gt=0).order_by('expiry_date','received_at'):
                        take=min(left,b.quantity_reserved);b.quantity_reserved-=take;b.save();StockMovement.objects.create(batch=b,kind='RELEASE',quantity_delta=take,reason=f'Expired {order.order_number}');left-=take
                        if not left:break
                order.status='CANCELLED';order.save();OrderStatusHistory.objects.create(order=order,from_status='PENDING',to_status='CANCELLED',note='Unpaid online reservation expired');count+=1
        self.stdout.write(f'Released {count} expired reservations')
