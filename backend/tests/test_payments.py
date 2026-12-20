import pytest
from core.models import Store
from payments.models import GatewayConfig

@pytest.mark.django_db
def test_gateway_config_secret_not_stored():
    s=Store.objects.create(name='Demo',slug='demo')
    g=GatewayConfig.objects.create(store=s,provider='SSLCOMMERZ',merchant_id='testbox')
    assert g.mode=='SANDBOX' and g.secret_env_var=='SSLCOMMERZ_STORE_PASSWD' and not hasattr(g,'secret')
