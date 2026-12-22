from django.urls import path
from .views import BrandListView, CategoryListView, ProductDetailView, ProductListView

urlpatterns = [
    path('categories/', CategoryListView.as_view(), name='category-list'),
    path('brands/', BrandListView.as_view(), name='brand-list'),
    path('products/', ProductListView.as_view(), name='product-list'),
    path('products/<slug:slug>/', ProductDetailView.as_view(), name='product-detail'),
]

from .staff_views import dashboard,create_product,coupons,customers,update_order_status,categories,update_product,archive_product,upload_image,brands,category_detail,brand_detail,inventory,store_settings,integrations,payments_list,check_payment,staff_users,audit_logs,delete_coupon
urlpatterns+=[path('staff/dashboard/',dashboard),path('staff/products/',create_product),path('staff/coupons/',coupons),path('staff/customers/',customers),path('staff/orders/<str:order_number>/status/',update_order_status)]

urlpatterns+=[path('staff/categories/',categories)]

urlpatterns+=[path('staff/products/<slug:slug>/',update_product)]

urlpatterns+=[path('staff/products/<slug:slug>/archive/',archive_product),path('staff/upload-image/',upload_image)]

urlpatterns+=[path('staff/brands/',brands),path('staff/brands/<slug:slug>/',brand_detail),path('staff/categories/<slug:slug>/',category_detail)]

urlpatterns+=[path('staff/inventory/',inventory)]

urlpatterns+=[path('staff/settings/',store_settings)]

urlpatterns+=[path('staff/integrations/',integrations)]

urlpatterns+=[path('staff/payments/',payments_list),path('staff/payments/<str:tran_id>/check/',check_payment)]

urlpatterns+=[path('staff/users/',staff_users),path('staff/audit/',audit_logs),path('staff/coupons/<str:code>/',delete_coupon)]
