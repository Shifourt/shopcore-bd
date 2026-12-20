# Deployment checklist

## Required environment
Copy `backend/.env.example` to server-only `.env`. Never commit it.
Set strong `SECRET_KEY`, `DEBUG=False`, exact `ALLOWED_HOSTS`, PostgreSQL `DATABASE_URL`, HTTPS `PUBLIC_BACKEND_URL`, `STOREFRONT_URL`, SSLCommerz live password and Meta CAPI token only in server env.

## Release steps
1. Backup PostgreSQL and test restore.
2. `python manage.py migrate`
3. `python manage.py check --deploy`
4. Build storefront/admin; serve behind HTTPS reverse proxy.
5. Run `send_outbox` and `release_expired_reservations` every minute via cron/Celery.
6. Verify SSLCommerz IPN from public HTTPS URL, Meta test events, catalog feed, COD + online order, staff login.
7. Monitor payment events, failed Meta events and notification logs.

## Safety
Rotate any secret ever shown in screenshot/chat. Live gateway/Meta/SMS credentials need owner approval. Public repo contains demo data only.
