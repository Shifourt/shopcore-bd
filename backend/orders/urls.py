from django.urls import path
from .views import CheckoutView,track_order,staff_orders
urlpatterns=[path('checkout/',CheckoutView.as_view(),name='checkout')]
urlpatterns+=[path('staff/orders/',staff_orders)]

urlpatterns+=[path('orders/track/',track_order)]
