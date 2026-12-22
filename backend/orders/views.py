from rest_framework import status
from rest_framework.permissions import AllowAny,IsAuthenticated
from rest_framework.decorators import api_view,permission_classes
from rest_framework.response import Response
from .models import Order
from rest_framework.response import Response
from rest_framework.views import APIView
from .serializers import CheckoutSerializer, OrderSerializer
from .services import create_cod_order
from payments.services import start_sslcommerz_payment
from marketing.services import queue_purchase,queue_order_notifications


class CheckoutView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order, created = create_cod_order(serializer.validated_data)
        data=OrderSerializer(order).data
        if order.payment_method=='ONLINE' and order.payment_status!='PAID':
            txn=start_sslcommerz_payment(order); data['payment_url']=txn.payment_url; data['payment_status']=txn.status
        return Response(data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def staff_orders(request):
    if not request.user.is_store_staff:return Response({'detail':'Staff only'},status=403)
    orders=Order.objects.prefetch_related('items').order_by('-created_at')[:100]
    return Response(OrderSerializer(orders,many=True).data)

from rest_framework.decorators import api_view,permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
@api_view(['POST'])
@permission_classes([AllowAny])
def track_order(request):
    from .models import Order
    number=(request.data.get('order_number') or '').strip().upper()
    phone=''.join(ch for ch in (request.data.get('phone') or '') if ch.isdigit())
    order=Order.objects.filter(order_number=number).prefetch_related('items','status_history').first()
    if not order or not phone or ''.join(ch for ch in order.customer_phone if ch.isdigit())[-11:]!=phone[-11:]:
        return Response({'detail':'Order not found. Check order number and phone.'},status=404)
    return Response({'order_number':order.order_number,'status':order.status,'payment_method':order.payment_method,'payment_status':order.payment_status,'total_paisa':order.total_paisa,'district':order.district,'created_at':str(order.created_at),'items':[{'product':i.product_name,'variant':i.variant_name,'quantity':i.quantity} for i in order.items.all()],'history':[{'status':h.to_status,'note':h.note,'at':str(h.created_at)} for h in order.status_history.all()]})
