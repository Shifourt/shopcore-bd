from django.urls import path
from .views import SSLCancelView,SSLFailView,SSLIPNView,SSLSuccessView
urlpatterns=[path('payments/sslcommerz/success/',SSLSuccessView.as_view()),path('payments/sslcommerz/fail/',SSLFailView.as_view()),path('payments/sslcommerz/cancel/',SSLCancelView.as_view()),path('payments/sslcommerz/ipn/',SSLIPNView.as_view())]
