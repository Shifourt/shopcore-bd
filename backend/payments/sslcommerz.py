import json, os, urllib.parse, urllib.request
from decimal import Decimal
from django.core.exceptions import ImproperlyConfigured

BASES={'SANDBOX':'https://sandbox.sslcommerz.com','LIVE':'https://securepay.sslcommerz.com'}

def _post(url,data):
    req=urllib.request.Request(url,data=urllib.parse.urlencode(data).encode(),headers={'Content-Type':'application/x-www-form-urlencoded'})
    with urllib.request.urlopen(req,timeout=20) as res:
        return json.loads(res.read().decode())

def _get(url,params):
    with urllib.request.urlopen(url+'?'+urllib.parse.urlencode(params),timeout=20) as res:
        return json.loads(res.read().decode())

def _secret(config):
    secret=os.environ.get(config.secret_env_var,'')
    if not config.merchant_id or not secret:
        raise ImproperlyConfigured('SSLCommerz merchant ID or secret env var is missing.')
    return secret

def initiate_payment(config,order,tran_id):
    base=BASES[config.mode]; backend=os.environ.get('PUBLIC_BACKEND_URL','http://127.0.0.1:8000').rstrip('/')
    payload={'store_id':config.merchant_id,'store_passwd':_secret(config),'total_amount':str(Decimal(order.total_paisa)/100),'currency':'BDT','tran_id':tran_id,'success_url':f'{backend}/api/v1/payments/sslcommerz/success/','fail_url':f'{backend}/api/v1/payments/sslcommerz/fail/','cancel_url':f'{backend}/api/v1/payments/sslcommerz/cancel/','ipn_url':f'{backend}/api/v1/payments/sslcommerz/ipn/','cus_name':order.customer_name,'cus_email':order.customer_email or 'customer@example.com','cus_add1':order.address,'cus_city':order.district,'cus_country':'Bangladesh','cus_phone':order.customer_phone,'shipping_method':'NO','product_name':order.order_number,'product_category':'general','product_profile':'general'}
    return _post(f'{base}/gwprocess/v4/api.php',payload)

def validate_payment(config,val_id):
    base=BASES[config.mode]
    return _get(f'{base}/validator/api/validationserverAPI.php',{'val_id':val_id,'store_id':config.merchant_id,'store_passwd':_secret(config),'format':'json'})
