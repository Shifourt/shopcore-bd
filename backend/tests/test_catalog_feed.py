import pytest
from rest_framework.test import APIClient
from catalog.management.commands.seed_demo import Command
@pytest.mark.django_db
def test_catalog_feed():
    Command().handle();r=APIClient().get('/api/v1/marketing/catalog.csv')
    body=r.content.decode();assert r.status_code==200 and 'SERUM-30' in body and '850.00 BDT' in body
