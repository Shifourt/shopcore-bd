from datetime import date, timedelta
from .models import InventoryBatch


def sellable_batches(variant, today=None, min_sellable_shelf_life_days=14):
    today = today or date.today()
    cutoff = today + timedelta(days=min_sellable_shelf_life_days)
    batches = InventoryBatch.objects.filter(variant=variant, status__in=[InventoryBatch.Status.ACTIVE, InventoryBatch.Status.NEAR_EXPIRY], quantity_on_hand__gt=0).order_by('expiry_date', 'received_at')
    return [b for b in batches if b.quantity_available > 0 and (b.expiry_date is None or b.expiry_date > cutoff)]


def available_quantity(variant, **kwargs):
    return sum(b.quantity_available for b in sellable_batches(variant, **kwargs))
