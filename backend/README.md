# ShopCore BD Backend

Modular Monolith Backend powered by Django and Django REST Framework.

## Setup

1. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   source .venv/bin/activate
   ```

2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Configure environment variables (copy from `.env.example`):
   ```bash
   cp .env.example .env
   ```

## Running the server

```bash
python manage.py migrate
python manage.py runserver
```

## Running tests

```bash
python -m pytest
```

## API Documentation

- Swagger UI: `http://localhost:8000/api/docs/swagger/`
- Redoc: `http://localhost:8000/api/docs/redoc/`
- OpenAPI Schema: `http://localhost:8000/api/schema/`
