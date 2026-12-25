from django.conf import settings
from django.utils import translation

LANGS = {"ru": "ru", "ky": "ky", "en": "en", "zh": "zh-hans", "zh-hans": "zh-hans"}


class LanguageMiddleware:
    """Язык ответа API берётся из ?lang=, язык админки из cookie переключателя. По умолчанию русский."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.startswith("/api/"):
            code = request.GET.get("lang")
        else:
            code = request.COOKIES.get(settings.LANGUAGE_COOKIE_NAME)
        with translation.override(LANGS.get(code, "ru")):
            return self.get_response(request)
