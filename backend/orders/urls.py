from django.urls import path
from .views import CheckoutView,staff_orders
urlpatterns=[path('checkout/',CheckoutView.as_view(),name='checkout')]
urlpatterns+=[path('staff/orders/',staff_orders)]
