from django.contrib import admin
from .models import InventoryBatch, StockMovement


@admin.register(InventoryBatch)
class BatchAdmin(admin.ModelAdmin):
    list_display = ('variant', 'batch_code', 'quantity_on_hand', 'quantity_reserved', 'expiry_date', 'status')
    list_filter = ('status', 'quarantine_reason')
    search_fields = ('batch_code', 'variant__sku')


@admin.register(StockMovement)
class MovementAdmin(admin.ModelAdmin):
    list_display = ('batch', 'kind', 'quantity_delta', 'created_at')
    readonly_fields = ('batch', 'kind', 'quantity_delta', 'reason', 'created_at')
