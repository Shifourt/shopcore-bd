from datetime import date, timedelta
import pytest
from core.models import Store
from catalog.models import Product, ProductVariant
from inventory.models import InventoryBatch
from inventory.services import available_quantity, sellable_batches


@pytest.mark.django_db
def test_fefo_excludes_expired_quarantined_and_short_shelf_life():
    store = Store.objects.create(name='Demo', slug='demo')
    p = Product.objects.create(store=store, name='Cream', slug='cream', kind='COSMETICS', status='ACTIVE')
    v = ProductVariant.objects.create(product=p, sku='CRM-50', price_paisa=85000)
    today = date(2026, 12, 19)
    InventoryBatch.objects.create(variant=v, batch_code='OLD', quantity_on_hand=5, expiry_date=today - timedelta(days=1), status='EXPIRED')
    InventoryBatch.objects.create(variant=v, batch_code='SHORT', quantity_on_hand=5, expiry_date=today + timedelta(days=10), status='ACTIVE')
    InventoryBatch.objects.create(variant=v, batch_code='HOLD', quantity_on_hand=5, expiry_date=today + timedelta(days=200), status='QUARANTINED', quarantine_reason='ADMIN_HOLD')
    near = InventoryBatch.objects.create(variant=v, batch_code='NEAR', quantity_on_hand=4, quantity_reserved=1, expiry_date=today + timedelta(days=60), status='NEAR_EXPIRY')
    far = InventoryBatch.objects.create(variant=v, batch_code='FAR', quantity_on_hand=10, expiry_date=today + timedelta(days=300), status='ACTIVE')
    assert [b.batch_code for b in sellable_batches(v, today=today)] == ['NEAR', 'FAR']
    assert available_quantity(v, today=today) == 13
    short = InventoryBatch.objects.get(batch_code='SHORT')
    assert short.refresh_status(today=today) == 'QUARANTINED'
    assert short.quarantine_reason == 'MIN_SHELF_LIFE'
