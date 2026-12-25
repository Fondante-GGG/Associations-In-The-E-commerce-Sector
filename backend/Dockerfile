FROM python:3.13-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN SECRET_KEY=build DEBUG=0 python manage.py collectstatic --noinput \
 && useradd -m app
# Том media может создаться с владельцем root, поэтому права выдаём при старте, а сервер запускаем не от root.
CMD ["sh", "-c", "mkdir -p media && chown -R app media && exec setpriv --reuid=app --regid=app --init-groups env HOME=/home/app sh -c 'python manage.py migrate --noinput && python manage.py setup_roles && exec gunicorn config.wsgi -b 0.0.0.0:8000 -w 3 --access-logfile -'"]