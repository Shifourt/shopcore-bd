from django.contrib.auth import authenticate
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view,permission_classes
from rest_framework.permissions import AllowAny,IsAuthenticated
from rest_framework.response import Response
@api_view(['POST'])
@permission_classes([AllowAny])
def staff_login(request):
    user=authenticate(username=request.data.get('email',''),password=request.data.get('password',''))
    if not user or not user.is_store_staff:return Response({'detail':'Invalid staff login'},status=400)
    token,_=Token.objects.get_or_create(user=user);return Response({'token':token.key,'email':user.email,'role':user.role})
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):return Response({'email':request.user.email,'role':request.user.role,'is_store_staff':request.user.is_store_staff})
