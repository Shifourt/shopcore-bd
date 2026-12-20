import uuid
from django.db import models
class MetaConfig(models.Model):
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    store=models.OneToOneField('core.Store',on_delete=models.CASCADE,related_name='meta_config')
    pixel_id=models.CharField(max_length=64,blank=True)
    access_token_env_var=models.CharField(max_length=128,default='META_CAPI_ACCESS_TOKEN',help_text='Token stays in server environment, never database/repo.')
    test_event_code=models.CharField(max_length=64,blank=True)
    domain_verification=models.CharField(max_length=255,blank=True)
    is_enabled=models.BooleanField(default=False)
    created_at=models.DateTimeField(auto_now_add=True);updated_at=models.DateTimeField(auto_now=True)
class MetaEvent(models.Model):
    class Status(models.TextChoices): PENDING='PENDING';SENT='SENT';FAILED='FAILED'
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    store=models.ForeignKey('core.Store',on_delete=models.CASCADE,related_name='meta_events')
    event_name=models.CharField(max_length=64);event_id=models.CharField(max_length=128,db_index=True)
    payload=models.JSONField(default=dict);status=models.CharField(max_length=16,choices=Status.choices,default=Status.PENDING)
    response=models.JSONField(default=dict,blank=True);attempts=models.PositiveIntegerField(default=0)
    created_at=models.DateTimeField(auto_now_add=True);sent_at=models.DateTimeField(null=True,blank=True)
    class Meta: constraints=[models.UniqueConstraint(fields=['store','event_name','event_id'],name='unique_meta_event')]
class NotificationLog(models.Model):
    class Channel(models.TextChoices): SMS='SMS';EMAIL='EMAIL'
    class Status(models.TextChoices): PENDING='PENDING';SENT='SENT';FAILED='FAILED'
    id=models.UUIDField(primary_key=True,default=uuid.uuid4,editable=False)
    store=models.ForeignKey('core.Store',on_delete=models.CASCADE,related_name='notifications')
    channel=models.CharField(max_length=16,choices=Channel.choices);recipient=models.CharField(max_length=255)
    template=models.CharField(max_length=128);payload=models.JSONField(default=dict)
    status=models.CharField(max_length=16,choices=Status.choices,default=Status.PENDING)
    error=models.TextField(blank=True);created_at=models.DateTimeField(auto_now_add=True);sent_at=models.DateTimeField(null=True,blank=True)
