import uuid
from datetime import date, timedelta
from django.db import models


class InventoryBatch(models.Model):
    class Status(models.TextChoices):
        ACTIVE = 'ACTIVE', 'Active'
        NEAR_EXPIRY = 'NEAR_EXPIRY', 'Near expiry'
        QUARANTINED = 'QUARANTINED', 'Quarantined'
        EXPIRED = 'EXPIRED', 'Expired'
        DEPLETED = 'DEPLETED', 'Depleted'

    class QuarantineReason(models.TextChoices):
        MIN_SHELF_LIFE = 'MIN_SHELF_LIFE', 'Minimum shelf life'
        EXPIRED = 'EXPIRED', 'Expired'
        DAMAGED = 'DAMAGED', 'Damaged'
        ADMIN_HOLD = 'ADMIN_HOLD', 'Admin hold'
        RETURNED_OPENED = 'RETURNED_OPENED', 'Returned opened'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    variant = models.ForeignKey('catalog.ProductVariant', on_delete=models.CASCADE, related_name='batches')
    batch_code = models.CharField(max_length=100)
    quantity_on_hand = models.PositiveIntegerField(default=0)
    quantity_reserved = models.PositiveIntegerField(default=0)
    expiry_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    quarantine_reason = models.CharField(max_length=30, choices=QuarantineReason.choices, blank=True)
    received_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['expiry_date', 'received_at']
        constraints = [models.UniqueConstraint(fields=['variant', 'batch_code'], name='uniq_batch_code_per_variant')]

    @property
    def quantity_available(self):
        return max(self.quantity_on_hand - self.quantity_reserved, 0)

    def refresh_status(self, today=None, min_sellable_shelf_life_days=14, near_expiry_warning_days=90):
        today = today or date.today()
        if self.quantity_on_hand == 0:
            self.status = self.Status.DEPLETED
        elif self.expiry_date and self.expiry_date <= today:
            self.status = self.Status.EXPIRED
            self.quarantine_reason = self.QuarantineReason.EXPIRED
        elif self.expiry_date and self.expiry_date <= today + timedelta(days=min_sellable_shelf_life_days):
            self.status = self.Status.QUARANTINED
            self.quarantine_reason = self.QuarantineReason.MIN_SHELF_LIFE
        elif self.status in (self.Status.QUARANTINED, self.Status.EXPIRED):
            pass
        elif self.expiry_date and self.expiry_date <= today + timedelta(days=near_expiry_warning_days):
            self.status = self.Status.NEAR_EXPIRY
            self.quarantine_reason = ''
        else:
            self.status = self.Status.ACTIVE
            self.quarantine_reason = ''
        return self.status

    def __str__(self):
        return f'{self.variant.sku} / {self.batch_code}'


class StockMovement(models.Model):
    class Kind(models.TextChoices):
        RECEIVE = 'RECEIVE', 'Receive'
        RESERVE = 'RESERVE', 'Reserve'
        RELEASE = 'RELEASE', 'Release'
        SELL = 'SELL', 'Sell'
        RETURN = 'RETURN', 'Return'
        ADJUST = 'ADJUST', 'Adjust'
        QUARANTINE = 'QUARANTINE', 'Quarantine'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    batch = models.ForeignKey(InventoryBatch, on_delete=models.CASCADE, related_name='movements')
    kind = models.CharField(max_length=20, choices=Kind.choices)
    quantity_delta = models.IntegerField()
    reason = models.CharField(max_length=240, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
