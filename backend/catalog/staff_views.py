from django.db.models import Count,Sum
from django.db.models.functions import TruncDate
from django.utils import timezone
from datetime import timedelta
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from rest_framework.decorators import api_view,permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from core.models import Store
from inventory.models import InventoryBatch
from orders.models import Coupon,Order,OrderStatusHistory
from .models import Brand,Category,Product,ProductImage,ProductVariant
from .serializers import ProductListSerializer as ProductSerializer

def save_variants(product,rows):
    for row in rows or []:
        sku=(row.get('sku') or '').strip()
        if not sku:continue
        v,_=ProductVariant.objects.update_or_create(product=product,sku=sku,defaults={'name':row.get('name') or 'Default','options':{'size':row.get('size',''),'color':row.get('color','')},'price_paisa':int(round(float(row.get('price_bdt') or 0)*100)),'compare_at_price_paisa':int(round(float(row['compare_at_bdt'])*100)) if row.get('compare_at_bdt') else None,'is_active':True})
        if row.get('stock') not in (None,''):
            batch=InventoryBatch.objects.filter(variant=v).first()
            if batch:batch.quantity_on_hand=int(row['stock']);batch.save()
            else:InventoryBatch.objects.create(variant=v,batch_code='ADMIN-001',quantity_on_hand=int(row['stock']))

def staff(request):
    return request.user.is_authenticated and request.user.is_store_staff

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    orders=Order.objects.all();paid=orders.filter(payment_status='PAID')
    cats=Category.objects.annotate(product_count=Count('products')).order_by('-product_count')[:5]
    recent=orders.order_by('-created_at')[:5]
    return Response({
      'total_sales_paisa':paid.aggregate(x=Sum('total_paisa'))['x'] or 0,
      'total_orders':orders.count(),'pending_orders':orders.filter(status='PENDING').count(),
      'products':Product.objects.count(),'customers':orders.values('customer_phone').distinct().count(),
      'cod_orders':orders.filter(payment_method='COD').count(),'online_orders':orders.filter(payment_method='ONLINE').count(),
      'categories':[{'name':c.name,'products':c.product_count} for c in cats],
      'sales_series':[{'date':str((timezone.localdate()-timedelta(days=i))),'sales_paisa':Order.objects.filter(payment_status='PAID',created_at__date=timezone.localdate()-timedelta(days=i)).aggregate(v=Sum('total_paisa'))['v'] or 0,'orders':Order.objects.filter(created_at__date=timezone.localdate()-timedelta(days=i)).count()} for i in range(13,-1,-1)],'recent_orders':[{'order_number':o.order_number,'customer_name':o.customer_name,'status':o.status,'payment_method':o.payment_method,'payment_status':o.payment_status,'total_paisa':o.total_paisa} for o in recent]})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_product(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    d=request.data;name=(d.get('name') or '').strip()
    if not name:return Response({'detail':'Name required'},status=400)
    store=Store.objects.filter(is_active=True).first() or Store.objects.first()
    category,_=Category.objects.get_or_create(store=store,slug=slugify(d.get('category') or 'General'),defaults={'name':d.get('category') or 'General'})
    brand=None
    if d.get('brand'):brand,_=Brand.objects.get_or_create(store=store,slug=slugify(d['brand']),defaults={'name':d['brand']})
    slug=slugify(name);base=slug;i=2
    while Product.objects.filter(store=store,slug=slug).exists():slug=f'{base}-{i}';i+=1
    product=Product.objects.create(store=store,category=category,brand=brand,name=name,slug=slug,description=d.get('description',''),kind=(d.get('kind') or 'OTHER').upper(),status=(d.get('status') or 'ACTIVE').upper(),is_returnable=bool(d.get('is_returnable',True)))
    price=int(round(float(d.get('price_bdt') or 0)*100));compare=d.get('compare_at_bdt')
    variant=ProductVariant.objects.create(product=product,sku=(d.get('sku') or slug.upper())[:80],name=d.get('variant_name') or 'Default',options={'size':d.get('size',''),'color':d.get('color','')},price_paisa=price,compare_at_price_paisa=int(round(float(compare)*100)) if compare else None)
    qty=int(d.get('stock') or 0)
    if qty:InventoryBatch.objects.create(variant=variant,batch_code='ADMIN-001',quantity_on_hand=qty)
    if d.get('image_url'):ProductImage.objects.create(product=product,variant=variant,image_url=d['image_url'],alt_text=name)
    save_variants(product,d.get('variants'))
    return Response(ProductSerializer(product).data,status=201)

@api_view(['GET','POST'])
@permission_classes([IsAuthenticated])
def coupons(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    store=Store.objects.filter(is_active=True).first() or Store.objects.first()
    if request.method=='POST':
        d=request.data;code=(d.get('code') or '').strip().upper()
        if not code:return Response({'detail':'Code required'},status=400)
        c,_=Coupon.objects.update_or_create(store=store,code=code,defaults={'kind':(d.get('kind') or 'PERCENT').upper(),'value':int(d.get('value') or 10),'is_active':True})
        return Response({'code':c.code,'kind':c.kind,'value':c.value,'used_count':c.used_count},status=201)
    return Response([{'code':c.code,'kind':c.kind,'value':c.value,'used_count':c.used_count,'is_active':c.is_active} for c in Coupon.objects.filter(store=store)])

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def customers(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    rows=Order.objects.values('customer_name','customer_phone','customer_email','district').annotate(orders=Count('id'),spent_paisa=Sum('total_paisa')).order_by('-orders')
    return Response(list(rows))

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_order_status(request,order_number):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    order=get_object_or_404(Order,order_number=order_number);new=(request.data.get('status') or '').upper()
    if new not in dict(Order._meta.get_field('status').choices):return Response({'detail':'Bad status'},status=400)
    old=order.status;order.status=new;order.save();OrderStatusHistory.objects.create(order=order,from_status=old,to_status=new,note='Admin update')
    return Response({'order_number':order.order_number,'status':order.status})

@api_view(['GET','POST'])
@permission_classes([IsAuthenticated])
def categories(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    store=Store.objects.filter(is_active=True).first() or Store.objects.first()
    if request.method=='POST':
        name=(request.data.get('name') or '').strip()
        if not name:return Response({'detail':'Name required'},status=400)
        parent=None
        if request.data.get('parent'):parent=Category.objects.filter(store=store,name=request.data['parent']).first()
        c,_=Category.objects.get_or_create(store=store,slug=slugify(name),defaults={'name':name,'parent':parent,'description':request.data.get('description','')})
        return Response({'id':str(c.id),'name':c.name,'slug':c.slug,'parent':c.parent.name if c.parent else ''},status=201)
    return Response([{'id':str(c.id),'name':c.name,'slug':c.slug,'parent':c.parent.name if c.parent else '', 'description':c.description,'products':c.products.count()} for c in Category.objects.filter(store=store).select_related('parent')])

@api_view(['PATCH'])
@permission_classes([IsAuthenticated])
def update_product(request,slug):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    product=get_object_or_404(Product,slug=slug);d=request.data;store=product.store
    if d.get('name'):product.name=d['name'].strip()
    if 'description' in d:product.description=d['description']
    if d.get('kind'):product.kind=d['kind'].upper()
    if d.get('status'):product.status=d['status'].upper()
    if d.get('category'):
        product.category,_=Category.objects.get_or_create(store=store,slug=slugify(d['category']),defaults={'name':d['category']})
    if d.get('brand'):
        product.brand,_=Brand.objects.get_or_create(store=store,slug=slugify(d['brand']),defaults={'name':d['brand']})
    product.save()
    variant=product.variants.first()
    if variant:
        if d.get('price_bdt') not in (None,''):variant.price_paisa=int(round(float(d['price_bdt'])*100))
        if d.get('compare_at_bdt') not in (None,''):variant.compare_at_price_paisa=int(round(float(d['compare_at_bdt'])*100))
        if d.get('sku'):variant.sku=d['sku']
        variant.save()
        if d.get('stock') not in (None,''):
            batch=variant.batches.first() if hasattr(variant,'batches') else InventoryBatch.objects.filter(variant=variant).first()
            if batch:batch.quantity_on_hand=int(d['stock']);batch.save()
            else:InventoryBatch.objects.create(variant=variant,batch_code='ADMIN-001',quantity_on_hand=int(d['stock']))
    save_variants(product,d.get('variants'))
    if d.get('image_url'):ProductImage.objects.update_or_create(product=product,defaults={'image_url':d['image_url'],'alt_text':product.name})
    return Response(ProductSerializer(product).data)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def archive_product(request,slug):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    product=get_object_or_404(Product,slug=slug);product.status='ARCHIVED';product.save()
    return Response({'slug':product.slug,'status':product.status})

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def upload_image(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    f=request.FILES.get('file')
    if not f:return Response({'detail':'File required'},status=400)
    from django.conf import settings
    from django.core.files.storage import FileSystemStorage
    fs=FileSystemStorage(location=settings.MEDIA_ROOT,base_url=settings.MEDIA_URL)
    name=fs.save('products/'+f.name,f)
    return Response({'url':request.build_absolute_uri(fs.url(name))},status=201)


@api_view(['GET', 'POST'])
@permission_classes([IsAuthenticated])
def brands(request):
    if not staff(request): return Response({'detail': 'Staff only'}, status=403)
    store = Store.objects.filter(is_active=True).first() or Store.objects.first()
    if request.method == 'POST':
        name = (request.data.get('name') or '').strip()
        if not name: return Response({'detail': 'Name required'}, status=400)
        b, _ = Brand.objects.get_or_create(store=store, slug=slugify(name), defaults={'name': name})
        return Response({'id': str(b.id), 'name': b.name, 'slug': b.slug}, status=201)
    return Response([{'id': str(b.id), 'name': b.name, 'slug': b.slug, 'products': b.products.count()}
                     for b in Brand.objects.filter(store=store)])

@api_view(['PATCH', 'DELETE'])
@permission_classes([IsAuthenticated])
def category_detail(request, slug):
    if not staff(request): return Response({'detail': 'Staff only'}, status=403)
    c = get_object_or_404(Category, slug=slug)
    if request.method == 'DELETE':
        if c.products.exists():
            return Response({'detail': 'Category has products. Move them first.'}, status=400)
        if c.children.exists():
            return Response({'detail': 'Category has sub-categories. Move them first.'}, status=400)
        c.delete(); return Response(status=204)
    name = (request.data.get('name') or '').strip()
    if name: c.name = name
    if 'description' in request.data: c.description = request.data['description']
    if 'parent' in request.data:
        c.parent = Category.objects.filter(store=c.store, name=request.data['parent']).exclude(id=c.id).first() if request.data['parent'] else None
    c.save()
    return Response({'id': str(c.id), 'name': c.name, 'slug': c.slug,
                     'parent': c.parent.name if c.parent else '', 'products': c.products.count()})

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def brand_detail(request, slug):
    if not staff(request): return Response({'detail': 'Staff only'}, status=403)
    b = get_object_or_404(Brand, slug=slug)
    if b.products.exists():
        return Response({'detail': 'Brand has products. Move them first.'}, status=400)
    b.delete(); return Response(status=204)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def inventory(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    from datetime import date,timedelta
    today=date.today();rows=[]
    for b in InventoryBatch.objects.select_related('variant','variant__product').order_by('expiry_date','received_at'):
        avail=max(b.quantity_on_hand-b.quantity_reserved,0)
        alert=''
        if avail<=5:alert='LOW_STOCK'
        if b.expiry_date and b.expiry_date<=today+timedelta(days=90):alert='EXPIRY_SOON'
        if b.status in ('EXPIRED','QUARANTINED'):alert=b.status
        rows.append({'product':b.variant.product.name,'sku':b.variant.sku,'batch':b.batch_code,'on_hand':b.quantity_on_hand,'reserved':b.quantity_reserved,'available':avail,'expiry':str(b.expiry_date) if b.expiry_date else '','status':b.status,'alert':alert})
    return Response(rows)

@api_view(['GET','PATCH'])
@permission_classes([IsAuthenticated])
def store_settings(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    from core.models import Store,StoreSetting
    from orders.models import ShippingZone
    store=Store.objects.filter(is_active=True).first() or Store.objects.first()
    cfg,_=StoreSetting.objects.get_or_create(store=store)
    if request.method=='PATCH':
        d=request.data
        if d.get('store_name'):store.name=d['store_name'];store.save()
        for f in ['reservation_ttl_minutes','near_expiry_warning_days','min_sellable_shelf_life_days','return_window_days']:
            if d.get(f) not in (None,''):setattr(cfg,f,int(d[f]))
        cfg.save()
        for z in d.get('shipping_zones') or []:
            ShippingZone.objects.update_or_create(store=store,name=z['name'],defaults={'districts':z.get('districts') or [],'charge_paisa':int(round(float(z.get('charge_bdt') or 0)*100)),'free_above_paisa':int(round(float(z['free_above_bdt'])*100)) if z.get('free_above_bdt') else None,'is_active':True})
    zones=[{'name':z.name,'districts':z.districts,'charge_bdt':z.charge_paisa/100,'free_above_bdt':z.free_above_paisa/100 if z.free_above_paisa else ''} for z in ShippingZone.objects.filter(store=store)]
    return Response({'store_name':store.name,'timezone':cfg.timezone,'currency':cfg.currency,'reservation_ttl_minutes':cfg.reservation_ttl_minutes,'near_expiry_warning_days':cfg.near_expiry_warning_days,'min_sellable_shelf_life_days':cfg.min_sellable_shelf_life_days,'return_window_days':cfg.return_window_days,'shipping_zones':zones})

@api_view(['GET','PATCH'])
@permission_classes([IsAuthenticated])
def integrations(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    from core.models import Store
    from marketing.models import MetaConfig
    from payments.models import GatewayConfig
    import os
    store=Store.objects.filter(is_active=True).first() or Store.objects.first()
    meta,_=MetaConfig.objects.get_or_create(store=store)
    gw,_=GatewayConfig.objects.get_or_create(store=store,provider='SSLCOMMERZ')
    if request.method=='PATCH':
        d=request.data
        if 'pixel_id' in d:meta.pixel_id=d['pixel_id'].strip()
        if 'test_event_code' in d:meta.test_event_code=d['test_event_code'].strip()
        if 'domain_verification' in d:meta.domain_verification=d['domain_verification'].strip()
        if 'meta_enabled' in d:meta.is_enabled=bool(d['meta_enabled'])
        meta.save()
        if 'merchant_id' in d:gw.merchant_id=d['merchant_id'].strip()
        if d.get('mode') in ('SANDBOX','LIVE'):gw.mode=d['mode']
        if 'gateway_enabled' in d:gw.is_enabled=bool(d['gateway_enabled'])
        gw.save()
    return Response({'pixel_id':meta.pixel_id,'test_event_code':meta.test_event_code,'domain_verification':meta.domain_verification,'meta_enabled':meta.is_enabled,'meta_token_set':bool(os.environ.get(meta.access_token_env_var)),'merchant_id':gw.merchant_id,'mode':gw.mode,'gateway_enabled':gw.is_enabled,'gateway_secret_set':bool(os.environ.get(gw.secret_env_var)),'catalog_feed':'/api/v1/marketing/catalog.csv'})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def payments_list(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    from payments.models import PaymentTransaction
    rows=[{'tran_id':t.tran_id,'order':t.order.order_number,'provider':t.provider,'amount_paisa':t.amount_paisa,'status':t.status,'created_at':str(t.created_at)} for t in PaymentTransaction.objects.select_related('order').order_by('-created_at')[:100]]
    return Response(rows)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def check_payment(request,tran_id):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    from payments.models import PaymentTransaction
    from payments.services import handle_sslcommerz_callback
    t=get_object_or_404(PaymentTransaction,tran_id=tran_id)
    if t.status=='PAID':return Response({'tran_id':t.tran_id,'status':t.status,'note':'Already paid'})
    if not t.gateway_val_id:return Response({'tran_id':t.tran_id,'status':t.status,'note':'No validation id yet — customer may not have finished payment'})
    handle_sslcommerz_callback({'tran_id':t.tran_id,'val_id':t.gateway_val_id},event_type='MANUAL_CHECK')
    t.refresh_from_db();return Response({'tran_id':t.tran_id,'status':t.status})

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def staff_users(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    from django.contrib.auth import get_user_model
    return Response([{'email':u.email,'name':u.full_name,'role':u.role,'is_active':u.is_active} for u in get_user_model().objects.filter(role__in=['OWNER','ADMIN','MANAGER','STAFF']).order_by('email')])

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def audit_logs(request):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    from core.models import AuditLog
    return Response([{'actor':a.actor_label,'action':a.action,'entity':a.entity_type,'entity_id':a.entity_id,'created_at':str(a.created_at)} for a in AuditLog.objects.order_by('-created_at')[:100]])

@api_view(['DELETE'])
@permission_classes([IsAuthenticated])
def delete_coupon(request,code):
    if not staff(request):return Response({'detail':'Staff only'},status=403)
    from orders.models import Coupon
    c=get_object_or_404(Coupon,code=code);c.delete();return Response({'deleted':code})
