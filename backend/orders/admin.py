from django.contrib import admin
from .models import Coupon,Order,OrderItem,OrderStatusHistory,ShippingZone
admin.site.register(ShippingZone); admin.site.register(Coupon)
class ItemInline(admin.TabularInline): model=OrderItem; extra=0
class HistoryInline(admin.TabularInline): model=OrderStatusHistory; extra=0
@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display=('order_number','customer_name','customer_phone','district','status','payment_method','total_paisa','created_at')
    list_filter=('status','payment_method','payment_status')
    search_fields=('order_number','customer_name','customer_phone')
    inlines=[ItemInline,HistoryInline]
