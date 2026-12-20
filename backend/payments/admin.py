from django.contrib import admin
from .models import GatewayConfig,PaymentEvent,PaymentTransaction
admin.site.register(GatewayConfig)
@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):
    list_display=('tran_id','order','provider','amount_paisa','status','created_at')
    list_filter=('provider','status')
    readonly_fields=('tran_id','raw_response','created_at','updated_at')
@admin.register(PaymentEvent)
class PaymentEventAdmin(admin.ModelAdmin):
    list_display=('provider','event_type','transaction','created_at')
    readonly_fields=('provider','event_type','transaction','payload','created_at')
    def has_add_permission(self,request): return False
    def has_change_permission(self,request,obj=None): return False
    def has_delete_permission(self,request,obj=None): return False
