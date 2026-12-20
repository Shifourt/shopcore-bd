import pytest
from django.core.management import call_command
from core.models import Store
from marketing.models import NotificationLog
@pytest.mark.django_db
def test_send_outbox(capsys):
    s=Store.objects.create(name='Demo',slug='demo');log=NotificationLog.objects.create(store=s,channel='SMS',recipient='01',template='order_placed',payload={})
    call_command('send_outbox');log.refresh_from_db();assert log.status=='SENT'
