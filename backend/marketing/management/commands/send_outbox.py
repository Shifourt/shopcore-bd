from django.core.management.base import BaseCommand
from marketing.models import MetaEvent,NotificationLog
from marketing.services import send_event,send_notification
class Command(BaseCommand):
    help='Send pending Meta events and notifications'
    def handle(self,*args,**options):
        m=n=0
        for e in MetaEvent.objects.filter(status='PENDING')[:100]:send_event(e);m+=1
        for log in NotificationLog.objects.filter(status='PENDING')[:100]:send_notification(log);n+=1
        self.stdout.write(f'Sent {m} Meta events, {n} notifications')
