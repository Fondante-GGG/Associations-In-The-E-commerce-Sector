# Сайт Ассоциации электронной коммерции Кыргызстана

Django 6 + DRF + Jazzmin (`backend/`), Next.js 16 + Tailwind + SCSS (`frontend/`).
Языки: русский, кыргызский, английский, китайский упрощённый.

## Локальный запуск

```bash
# API и админка: http://localhost:8010/admin/
cd backend
uv venv .venv && uv pip install -p .venv/bin/python -r requirements.txt
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo          # примеры контента и роли
.venv/bin/python manage.py createsuperuser
.venv/bin/python manage.py runserver 8010

# Сайт: http://localhost:3010
cd frontend
npm install
npm run dev
```

Без `POSTGRES_DB` используется SQLite. Документация API: http://localhost:8010/api/docs
Тесты: `.venv/bin/python manage.py test`

## Сервер

```bash
cp .env.example .env      # заполнить SECRET_KEY, пароль базы, домен
docker compose up -d --build
docker compose exec -u app backend python manage.py createsuperuser
docker compose exec -u app backend python manage.py seed_demo   # по желанию
```

HTTPS: поставьте перед nginx свой прокси с сертификатом (Caddy, Cloudflare, certbot) и включите `HTTPS=1`.
Если перед nginx есть прокси, настройте в `deploy/nginx.conf` `real_ip_header`, иначе лимит форм будет общим для всех посетителей.

## Резервные копии

Контейнер `backup` раз в сутки складывает дамп базы и архив файлов в `./backups`, хранит 14 дней. Файлы доступны только root: в них персональные данные. Восстановление (от root):

```bash
docker compose exec -T db sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists' < backups/db-ДАТА.dump
docker compose exec -T -u root backend tar xz -C /app/media < backups/media-ДАТА.tar.gz
```

## Где что менять

| Что | Где |
| --- | --- |
| Тексты интерфейса | `frontend/lib/dict/{ru,ky,en,zh}.ts` |
| Цвета и размеры | `frontend/app/globals.css` |
| Логотип | `frontend/public/logo.png`, `frontend/app/icon.png`, `frontend/app/apple-icon.png`, `backend/static/admin/logo.png` |
| Иллюстрации | `frontend/components/art.tsx` |
| Контент | админка, см. [инструкцию редактора](docs/editor.md) |
| Автоперевод | сервисы `worker` и `translator` в `docker-compose.yml`, код в `backend/core/autotranslate.py`. Локально включается переменной `TRANSLATE_URL` |
