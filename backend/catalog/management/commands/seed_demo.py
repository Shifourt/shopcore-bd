from datetime import date, timedelta
from django.core.management.base import BaseCommand
from core.models import Store, StoreSetting
from catalog.models import Brand, Category, Product, ProductImage, ProductVariant
from inventory.models import InventoryBatch
from orders.models import Coupon, ShippingZone


class Command(BaseCommand):
    help = 'Seed idempotent fashion and cosmetics demo catalog'

    def handle(self, *args, **options):
        store, _ = Store.objects.update_or_create(slug='shopcore-demo', defaults={'name': 'ShopCore Demo', 'is_active': True})
        StoreSetting.objects.get_or_create(store=store)
        cats = {}
        for name, slug, order in [('Fashion','fashion',1),('Dresses','dresses',2),('Cosmetics','cosmetics',3),('Skincare','skincare',4)]:
            cats[slug], _ = Category.objects.update_or_create(store=store, slug=slug, defaults={'name': name, 'sort_order': order, 'is_active': True})
        cats['dresses'].parent = cats['fashion']; cats['dresses'].save(update_fields=['parent'])
        cats['skincare'].parent = cats['cosmetics']; cats['skincare'].save(update_fields=['parent'])
        brand, _ = Brand.objects.update_or_create(store=store, slug='demo-brand', defaults={'name': 'Demo Brand', 'is_active': True})
        items = [
            ('Summer Cotton Dress','summer-cotton-dress','dresses','FASHION',{'fabric':'cotton','material':'100% cotton'},True,[('DRESS-M-RED','M / Red',{'size':'M','color':'Red'},149900,189900,20,None),('DRESS-L-RED','L / Red',{'size':'L','color':'Red'},149900,189900,15,None)]),
            ('Men Oxford Shirt','men-oxford-shirt','fashion','FASHION',{'fabric':'oxford cotton'},True,[('SHIRT-M-BLUE','M / Blue',{'size':'M','color':'Blue'},129900,159900,25,None),('SHIRT-L-BLUE','L / Blue',{'size':'L','color':'Blue'},129900,159900,18,None)]),
            ('Vitamin C Serum 30ml','vitamin-c-serum-30ml','skincare','COSMETICS',{'ingredients':'vitamin C, hyaluronic acid','skin_type':'all','authenticity':'demo data'},False,[('SERUM-30','30ml',{'volume':'30ml'},85000,105000,30,300),('SERUM-50','50ml',{'volume':'50ml'},125000,150000,12,300)]),
            ('Matte Lipstick Rose','matte-lipstick-rose','cosmetics','COSMETICS',{'shade':'Rose','authenticity':'demo data'},False,[('LIP-ROSE','Rose',{'shade':'Rose'},55000,70000,40,240)]),
        ]
        for name, slug, cat, kind, attrs, returnable, variants in items:
            product, _ = Product.objects.update_or_create(store=store, slug=slug, defaults={'name': name, 'category': cats[cat], 'brand': brand, 'kind': kind, 'status': 'ACTIVE', 'attributes': attrs, 'is_returnable': returnable, 'description': f'Demo {name} for ShopCore BD.'})
            ProductImage.objects.update_or_create(product=product, sort_order=0, defaults={'image_url': f'https://placehold.co/900x1100/png?text={slug}', 'alt_text': name})
            for sku, vname, opts, price, compare, qty, expiry_days in variants:
                variant, _ = ProductVariant.objects.update_or_create(product=product, sku=sku, defaults={'name': vname, 'options': opts, 'price_paisa': price, 'compare_at_price_paisa': compare, 'is_active': True})
                InventoryBatch.objects.update_or_create(variant=variant, batch_code='DEMO-001', defaults={'quantity_on_hand': qty, 'quantity_reserved': 0, 'expiry_date': date.today() + timedelta(days=expiry_days) if expiry_days else None, 'status': 'ACTIVE', 'quarantine_reason': ''})
        ShippingZone.objects.update_or_create(store=store, name='Inside Dhaka', defaults={'districts': ['Dhaka'], 'charge_paisa': 6000, 'free_above_paisa': 200000, 'is_active': True})
        ShippingZone.objects.update_or_create(store=store, name='Outside Dhaka', defaults={'districts': [], 'charge_paisa': 12000, 'free_above_paisa': 300000, 'is_active': True})
        Coupon.objects.update_or_create(store=store, code='WELCOME10', defaults={'kind': 'PERCENT', 'value': 10, 'max_discount_paisa': 30000, 'is_active': True})
        self.stdout.write(self.style.SUCCESS(f'Seeded {Product.objects.filter(store=store).count()} demo products'))
