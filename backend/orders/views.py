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
