import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured
from django.utils.translation import gettext_lazy as _

BASE_DIR = Path(__file__).resolve().parent.parent
env = os.environ.get


def env_list(name, default=""):
    return [v.strip() for v in env(name, default).split(",") if v.strip()]


DEBUG = env("DEBUG", "1") == "1"
SECRET_KEY = env("SECRET_KEY") or ("dev-only-insecure-key" if DEBUG else "")
if not SECRET_KEY:
    raise ImproperlyConfigured("Задайте SECRET_KEY в .env")

ALLOWED_HOSTS = env_list("ALLOWED_HOSTS", "localhost,127.0.0.1")
CSRF_TRUSTED_ORIGINS = env_list("CSRF_TRUSTED_ORIGINS")

INSTALLED_APPS = [
    "modeltranslation",
    "jazzmin",
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "drf_spectacular",
    "tinymce",
    "core",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "core.middleware.LanguageMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ]
        },
    }
]

# PostgreSQL, если задан POSTGRES_DB, иначе SQLite для локальной разработки.
if env("POSTGRES_DB"):
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": env("POSTGRES_DB"),
            "USER": env("POSTGRES_USER"),
            "PASSWORD": env("POSTGRES_PASSWORD"),
            "HOST": env("POSTGRES_HOST", "db"),
            "PORT": env("POSTGRES_PORT", "5432"),
        }
    }
else:
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}}

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": f"django.contrib.auth.password_validation.{n}"}
    for n in ("UserAttributeSimilarityValidator", "MinimumLengthValidator", "CommonPasswordValidator", "NumericPasswordValidator")
]

LANGUAGE_CODE = "ru"
LOCALE_PATHS = [BASE_DIR / "core" / "locale"]
LANGUAGE_COOKIE_AGE = 31536000
LANGUAGES = [("ru", "Русский"), ("ky", "Кыргызча"), ("en", "English"), ("zh-hans", "简体中文")]
MODELTRANSLATION_DEFAULT_LANGUAGE = "ru"
# Пока автоперевод не готов, показываем текст на том языке, который заполнен.
MODELTRANSLATION_FALLBACK_LANGUAGES = ("ru", "en", "zh-hans", "ky")
TIME_ZONE = "Asia/Bishkek"
USE_I18N = True
USE_TZ = True

X_FRAME_OPTIONS = "SAMEORIGIN"  # модальные окна Jazzmin

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STATICFILES_DIRS = [BASE_DIR / "static"]
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    # Включайте вместе с сертификатом: без HTTPS вход в админку перестанет работать.
    if env("HTTPS", "0") == "1":
        SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = True
        SECURE_HSTS_SECONDS = 31536000

CACHES = {
    "default": {"BACKEND": "django.core.cache.backends.redis.RedisCache", "LOCATION": env("REDIS_URL")}
    if env("REDIS_URL")
    else {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}
}

# Ошибки сервера видны в `docker compose logs backend`
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "WARNING"},
}

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.AllowAny"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_THROTTLE_RATES": {"forms": env("FORMS_RATE", "10/hour")},
    "NUM_PROXIES": int(env("NUM_PROXIES", "1")),
    "UNAUTHENTICATED_USER": None,
}
SPECTACULAR_SETTINGS = {"TITLE": "API сайта ассоциации электронной коммерции", "VERSION": "1.0.0"}

# Уведомления
SITE_URL = env("SITE_URL", "http://localhost:3010")
EMAIL_HOST = env("EMAIL_HOST", "")
EMAIL_BACKEND = f"django.core.mail.backends.{'smtp' if EMAIL_HOST else 'console'}.EmailBackend"
EMAIL_PORT = int(env("EMAIL_PORT", "587"))
EMAIL_HOST_USER = env("EMAIL_HOST_USER", "")
EMAIL_HOST_PASSWORD = env("EMAIL_HOST_PASSWORD", "")
EMAIL_USE_TLS = env("EMAIL_USE_TLS", "1") == "1"
EMAIL_TIMEOUT = 15
DEFAULT_FROM_EMAIL = env("DEFAULT_FROM_EMAIL", "noreply@example.kg")
MANAGER_EMAILS = env_list("MANAGER_EMAILS")
TELEGRAM_BOT_TOKEN = env("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_CHAT_ID = env("TELEGRAM_CHAT_ID", "")
# Cloudflare Turnstile: без ключа проверка выключена, работают honeypot и лимит запросов.
TURNSTILE_SECRET = env("TURNSTILE_SECRET", "")

# LibreTranslate на нашем сервере. Без адреса автоперевод выключен.
TRANSLATE_URL = env("TRANSLATE_URL", "").rstrip("/")

TINYMCE_DEFAULT_CONFIG = {
    "height": 420,
    "menubar": False,
    "plugins": "link lists table autolink",
    "toolbar": "undo redo | blocks | bold italic | bullist numlist | link table | removeformat",
    "block_formats": _("Абзац=p; Заголовок=h2; Подзаголовок=h3; Цитата=blockquote"),
    "promotion": False,
    "branding": False,
}

JAZZMIN_SETTINGS = {
    "site_title": _("Админка ассоциации"),
    "site_header": _("Ассоциация"),
    "site_brand": _("Ассоциация ЭК"),
    "site_logo": "admin/logo.png",
    "login_logo": "admin/logo.png",
    "site_icon": "admin/logo.png",
    "welcome_sign": _("Вход в панель управления сайтом"),
    "copyright": _("Ассоциация электронной коммерции Кыргызстана"),
    "search_model": ["core.Member", "core.News", "core.Application"],
    "topmenu_links": [
        {"name": _("Открыть сайт"), "url": SITE_URL, "new_window": True},
        {"name": _("Новые заявки"), "url": "/admin/core/application/?status__exact=new"},
    ],
    "order_with_respect_to": [
        "core.Application", "core.Message", "core.EventRegistration",
        "core.News", "core.NewsCategory", "core.Event",
        "core.Member", "core.MemberCategory", "core.Direction",
        "core.Page", "core.Leader", "core.Document", "core.SiteSettings", "auth",
    ],
    "icons": {
        "auth": "fas fa-users-cog", "auth.user": "fas fa-user", "auth.Group": "fas fa-user-shield",
        "core.Application": "fas fa-file-signature", "core.Message": "fas fa-envelope",
        "core.EventRegistration": "fas fa-clipboard-list", "core.News": "fas fa-newspaper",
        "core.NewsCategory": "fas fa-tags", "core.Event": "fas fa-calendar-alt",
        "core.Member": "fas fa-building", "core.MemberCategory": "fas fa-layer-group",
        "core.Direction": "fas fa-compass", "core.Page": "fas fa-file-alt",
        "core.Leader": "fas fa-user-tie", "core.Document": "fas fa-file-pdf",
        "core.SiteSettings": "fas fa-sliders-h", "admin.LogEntry": "fas fa-history",
    },
    "changeform_format": "horizontal_tabs",
    "custom_css": "admin/brand.css",
    "related_modal_active": True,
    "language_chooser": True,
}
JAZZMIN_UI_TWEAKS = {
    "primary": "#114d5d",
    "navbar_fixed": True,
    "sidebar_nav_child_indent": True,
    "default_theme_mode": "light",
    "actions_sticky_top": True,
}
