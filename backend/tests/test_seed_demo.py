import pytest
from django.core.management import call_command
from catalog.models import Product


@pytest.mark.django_db
def test_seed_demo_idempotent():
    call_command('seed_demo')
    call_command('seed_demo')
    assert Product.objects.count() == 4
    assert Product.objects.filter(kind='COSMETICS', is_returnable=False).count() == 2
