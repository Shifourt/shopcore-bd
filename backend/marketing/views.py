from rest_framework.decorators import api_view,permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import MetaConfig
import csv,os
from django.http import HttpResponse
from catalog.models import ProductVariant
from inventory.services import available_quantity
@api_view(['GET'])
@permission_classes([AllowAny])
def meta_config(request):
    c=MetaConfig.objects.filter(is_enabled=True).exclude(pixel_id='').first()
    return Response({'pixel_id':c.pixel_id if c else '', 'enabled':bool(c)})

@api_view(['GET'])
@permission_classes([AllowAny])
def catalog_feed(request):
    base=os.environ.get('STOREFRONT_URL','http://localhost:3000').rstrip('/')
    res=HttpResponse(content_type='text/csv');res['Content-Disposition']='attachment; filename="catalog.csv"'
    w=csv.writer(res);w.writerow(['id','title','description','availability','condition','price','link','image_link','brand'])
    variants=ProductVariant.objects.filter(is_active=True,product__status='ACTIVE').select_related('product','product__brand').prefetch_related('product__images')
    for v in variants:
        img=v.product.images.first();w.writerow([v.sku,f"{v.product.name} - {v.name}",v.product.description,'in stock' if available_quantity(v)>0 else 'out of stock','new',f"{v.price_paisa/100:.2f} BDT",f"{base}/products/{v.product.slug}",img.image_url if img else '',v.product.brand.name if v.product.brand else ''])
    return res
