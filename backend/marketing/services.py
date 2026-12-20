import hashlib,json,os,re,urllib.request
from django.utils import timezone
from .models import MetaConfig,MetaEvent,NotificationLog
def _hash(v):
    v=re.sub(r'[^a-z0-9@.]','',str(v).strip().lower())
    return hashlib.sha256(v.encode()).hexdigest() if v else None
def _phone(v):
    d=re.sub(r'\D','',str(v))
    if d.startswith('0'):d='880'+d[1:]
    return hashlib.sha256(d.encode()).hexdigest() if d else None
def queue_purchase(order):
    cfg=MetaConfig.objects.filter(store=order.store,is_enabled=True).exclude(pixel_id='').first()
    if not cfg:return None
    user={}
    if order.customer_email:user['em']=[_hash(order.customer_email)]
    if order.customer_phone:user['ph']=[_phone(order.customer_phone)]
    parts=order.customer_name.split()
    if parts:user['fn']=[_hash(parts[0])]
    if len(parts)>1:user['ln']=[_hash(parts[-1])]
    user['country']=[_hash('bd')];user['external_id']=[_hash(order.customer_phone or order.order_number)]
    payload={'event_name':'Purchase','event_time':int(timezone.now().timestamp()),'event_id':order.order_number,'action_source':'website','user_data':user,'custom_data':{'currency':'BDT','value':order.total_paisa/100,'order_id':order.order_number,'content_ids':[i.sku for i in order.items.all()],'content_type':'product'}}
    event,_=MetaEvent.objects.get_or_create(store=order.store,event_name='Purchase',event_id=order.order_number,defaults={'payload':payload})
    return event
def _post(url,data):
    req=urllib.request.Request(url,data=json.dumps(data).encode(),headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=20) as r:return json.loads(r.read().decode() or '{}')
def send_event(event):
    cfg=MetaConfig.objects.filter(store=event.store,is_enabled=True).exclude(pixel_id='').first()
    token=os.environ.get(cfg.access_token_env_var,'') if cfg else ''
    if not cfg or not token:event.status='FAILED';event.response={'error':'Meta not configured'};event.save();return event
    body={'data':[event.payload]}
    if cfg.test_event_code:body['test_event_code']=cfg.test_event_code
    event.attempts+=1
    try:
        event.response=_post(f'https://graph.facebook.com/v21.0/{cfg.pixel_id}/events?access_token={token}',body)
        event.status='SENT';event.sent_at=timezone.now()
    except Exception as e:
        event.status='FAILED';event.response={'error':str(e)}
    event.save();return event

def queue_order_notifications(order):
    payload={'order_number':order.order_number,'total_bdt':order.total_paisa/100,'payment_method':order.payment_method,'status':order.status}
    logs=[]
    if order.customer_phone:logs.append(NotificationLog.objects.create(store=order.store,channel='SMS',recipient=order.customer_phone,template='order_placed',payload=payload))
    if order.customer_email:logs.append(NotificationLog.objects.create(store=order.store,channel='EMAIL',recipient=order.customer_email,template='order_placed',payload=payload))
    return logs
def send_notification(log):
    # Console provider first; real SMS/email adapters plug in here with env credentials.
    print(f"[notification:{log.channel}] {log.recipient} {log.template} {log.payload}")
    log.status='SENT';log.sent_at=timezone.now();log.save();return log
