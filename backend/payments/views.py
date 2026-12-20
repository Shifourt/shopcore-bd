import os
from django.http import HttpResponseRedirect, JsonResponse
from django.utils.decorators import method_decorator
from django.views import View
from django.views.decorators.csrf import csrf_exempt
from .services import handle_sslcommerz_callback


@method_decorator(csrf_exempt,name='dispatch')
class SSLCallbackView(View):
    event_type='CALLBACK'
    def post(self,request):
        txn=handle_sslcommerz_callback(request.POST,self.event_type)
        storefront=os.environ.get('STOREFRONT_URL','http://localhost:3000').rstrip('/')
        status=txn.status.lower() if txn else 'unknown'
        order=txn.order.order_number if txn else ''
        return HttpResponseRedirect(f'{storefront}/payment/result?status={status}&order={order}')

class SSLSuccessView(SSLCallbackView): event_type='SUCCESS'
class SSLFailView(SSLCallbackView): event_type='FAIL'
class SSLCancelView(SSLCallbackView): event_type='CANCEL'

@method_decorator(csrf_exempt,name='dispatch')
class SSLIPNView(View):
    def post(self,request):
        handle_sslcommerz_callback(request.POST,'IPN')
        return JsonResponse({'ok':True})
