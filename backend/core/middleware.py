from django.utils import translation

LANGS = {"ru": "ru", "ky": "ky", "en": "en", "zh": "zh-hans", "zh-hans": "zh-hans"}


class ApiLanguageMiddleware:
    """Язык ответа API берётся из ?lang=, админка всегда на языке по умолчанию."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        lang = "ru"
        if request.path.startswith("/api/"):
            lang = LANGS.get(request.GET.get("lang", "ru"), "ru")
        with translation.override(lang):
            return self.get_response(request)
