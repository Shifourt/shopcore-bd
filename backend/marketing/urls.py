from django.urls import path
from .views import meta_config,catalog_feed
urlpatterns=[path('marketing/meta-config/',meta_config),path('marketing/catalog.csv',catalog_feed)]
