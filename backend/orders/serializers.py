from rest_framework import serializers
from .models import Order, OrderItem


class CheckoutItemSerializer(serializers.Serializer):
    variant_id = serializers.UUIDField()
    quantity = serializers.IntegerField(min_value=1, max_value=20)


class CheckoutSerializer(serializers.Serializer):
    payment_method = serializers.ChoiceField(choices=['COD','ONLINE'], default='COD')
    customer_name = serializers.CharField(max_length=160)
    customer_phone = serializers.CharField(max_length=30)
    customer_email = serializers.EmailField(required=False, allow_blank=True, default='')
    district = serializers.CharField(max_length=80)
    address = serializers.CharField()
    note = serializers.CharField(required=False, allow_blank=True, default='')
    coupon_code = serializers.CharField(required=False, allow_blank=True, default='')
    idempotency_key = serializers.CharField(required=False, allow_blank=True, default='', max_length=100)
    items = CheckoutItemSerializer(many=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError('Cart is empty.')
        return value


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['product_name', 'variant_name', 'sku', 'unit_price_paisa', 'quantity', 'line_total_paisa']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    class Meta:
        model = Order
        fields = ['id', 'order_number', 'customer_name', 'customer_phone', 'district', 'address', 'status', 'payment_method', 'payment_status', 'subtotal_paisa', 'discount_paisa', 'shipping_paisa', 'total_paisa', 'coupon_code', 'items', 'created_at']
