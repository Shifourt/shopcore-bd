from django.contrib import admin
from .models import MetaConfig,MetaEvent,NotificationLog
admin.site.register(MetaConfig)
@admin.register(MetaEvent)
class MetaEventAdmin(admin.ModelAdmin):
    list_display=('event_name','event_id','status','attempts','created_at');readonly_fields=('payload','response','created_at')
@admin.register(NotificationLog)
class NotificationAdmin(admin.ModelAdmin):
    list_display=('channel','recipient','template','status','created_at');readonly_fields=('payload','created_at')
