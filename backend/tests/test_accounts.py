import pytest
from django.contrib.auth import get_user_model

User = get_user_model()


@pytest.mark.django_db
def test_create_customer_user():
    user = User.objects.create_user(email='Customer@Example.com', password='test-pass-12345')
    assert user.email == 'Customer@example.com'
    assert user.role == User.Role.CUSTOMER
    assert user.is_staff is False
    assert user.check_password('test-pass-12345')


@pytest.mark.django_db
def test_staff_role_sets_is_staff():
    user = User.objects.create_user(email='staff@example.com', password='test-pass-12345', role=User.Role.MANAGER)
    assert user.is_staff is True
    assert user.is_store_staff is True


@pytest.mark.django_db
def test_create_superuser():
    user = User.objects.create_superuser(email='owner@example.com', password='test-pass-12345')
    assert user.role == User.Role.OWNER
    assert user.is_staff is True
    assert user.is_superuser is True
