import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError
from core.models import AuditLog, Store, StoreSetting


@pytest.mark.django_db
def test_store_setting_defaults():
    store = Store.objects.create(name='Demo Store', slug='demo-store')
    setting = StoreSetting.objects.create(store=store)
    assert setting.timezone == 'Asia/Dhaka'
    assert setting.currency == 'BDT'
    assert setting.reservation_ttl_minutes == 15
    assert setting.near_expiry_warning_days == 90
    assert setting.min_sellable_shelf_life_days == 14
    assert setting.return_window_days == 7
    assert setting.payment_reconciliation_timeout_minutes == 10


@pytest.mark.django_db
def test_store_slug_unique():
    Store.objects.create(name='One', slug='same')
    with pytest.raises(IntegrityError):
        Store.objects.create(name='Two', slug='same')


@pytest.mark.django_db
def test_audit_log_immutable():
    log = AuditLog.objects.create(action='created', entity_type='Store', entity_id='1')
    log.action = 'changed'
    with pytest.raises(ValidationError):
        log.save()
    with pytest.raises(ValidationError):
        log.delete()
