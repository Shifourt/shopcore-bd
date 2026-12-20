import pytest
from rest_framework.test import APIClient
from core.models import Store
from marketing.models import MetaConfig
@pytest.mark.django_db
def test_public_meta_config_no_token():
    s=Store.objects.create(name='Demo',slug='demo');MetaConfig.objects.create(store=s,pixel_id='123',is_enabled=True)
    r=APIClient().get('/api/v1/marketing/meta-config/')
    assert r.status_code==200 and r.data=={'pixel_id':'123','enabled':True}
