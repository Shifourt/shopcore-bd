import pytest
from core.models import Store
from marketing.models import MetaConfig,MetaEvent
@pytest.mark.django_db
def test_meta_config_secret_in_env():
    s=Store.objects.create(name='Demo',slug='demo');c=MetaConfig.objects.create(store=s,pixel_id='123')
    assert c.access_token_env_var=='META_CAPI_ACCESS_TOKEN' and not hasattr(c,'access_token')
    e=MetaEvent.objects.create(store=s,event_name='Purchase',event_id='order-1')
    assert e.status=='PENDING'
