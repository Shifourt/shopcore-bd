from django.urls import path
from .views import staff_login,me
urlpatterns=[path('auth/staff-login/',staff_login),path('auth/me/',me)]
