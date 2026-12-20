from rest_framework.decorators import api_view,permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import MetaConfig
@api_view(['GET'])
@permission_classes([AllowAny])
def meta_config(request):
    c=MetaConfig.objects.filter(is_enabled=True).exclude(pixel_id='').first()
    return Response({'pixel_id':c.pixel_id if c else '', 'enabled':bool(c)})
