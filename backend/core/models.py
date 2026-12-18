import uuid
from django.core.exceptions import ValidationError
from django.db import models


class TimeStampedModel(models.Model):
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        abstract = True


class Store(TimeStampedModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=200, unique=True)
    is_active = models.BooleanField(default=True)
    def __str__(self):
        return self.name


class StoreSetting(TimeStampedModel):
    store = models.OneToOneField(Store, on_delete=models.CASCADE, related_name='setting')
    timezone = models.CharField(max_length=64, default='Asia/Dhaka')
    currency = models.CharField(max_length=3, default='BDT')
    reservation_ttl_minutes = models.PositiveIntegerField(default=15)
    near_expiry_warning_days = models.PositiveIntegerField(default=90)
    min_sellable_shelf_life_days = models.PositiveIntegerField(default=14)
    return_window_days = models.PositiveIntegerField(default=7)
    payment_reconciliation_timeout_minutes = models.PositiveIntegerField(default=10)
    def __str__(self):
        return f'Settings for {self.store}'


class AuditLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    store = models.ForeignKey(Store, on_delete=models.SET_NULL, null=True, blank=True, related_name='audit_logs')
    actor_label = models.CharField(max_length=200, blank=True)
    action = models.CharField(max_length=100)
    entity_type = models.CharField(max_length=100)
    entity_id = models.CharField(max_length=200, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    class Meta:
        ordering = ['-created_at']
    def save(self, *args, **kwargs):
        if self.pk and AuditLog.objects.filter(pk=self.pk).exists():
            raise ValidationError('AuditLog rows are immutable.')
        super().save(*args, **kwargs)
    def delete(self, *args, **kwargs):
        raise ValidationError('AuditLog rows are immutable.')
    def __str__(self):
        return f'{self.action} {self.entity_type}:{self.entity_id}'
