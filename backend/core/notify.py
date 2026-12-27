import json
import logging
import re
import threading
import urllib.request

from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.utils import translation

log = logging.getLogger(__name__)

THANKS = {
    "ru": ("Мы получили ваше обращение", "{hello}\n\nМы получили ваше обращение: {topic}. Менеджер ответит вам в рабочее время."),
    "ky": ("Кайрылууңузду алдык", "{hello}\n\nКайрылууңузду алдык: {topic}. Менеджер жумуш убактысында жооп берет."),
    "en": ("We have received your request", "{hello}\n\nWe have received your request: {topic}. A manager will reply during working hours."),
    "zh-hans": ("我们已收到您的信息", "{hello}\n\n我们已收到您的信息：{topic}。工作人员将在工作时间内回复您。"),
}
HELLO = {
    "ru": ("Здравствуйте, {name}!", "Здравствуйте!"),
    "ky": ("Саламатсызбы, {name}!", "Саламатсызбы!"),
    "en": ("Hello {name},", "Hello,"),
    "zh-hans": ("{name}，您好！", "您好！"),
}
# Письмо уходит на любой указанный адрес, поэтому ссылка или реклама в поле «Имя» не должна в него попасть.
PERSON = re.compile(r"[^\W\d_]+(?:(?:\. ?| |[-'’])[^\W\d_]+){0,4}\.?")
TOPICS = {
    "application": {"ru": "заявка на вступление", "ky": "мүчөлүккө арыз", "en": "membership application", "zh-hans": "入会申请"},
    "message": {"ru": "сообщение с сайта", "ky": "сайттан билдирүү", "en": "website message", "zh-hans": "网站留言"},
    "registration": {"ru": "регистрация на событие", "ky": "иш-чарага катталуу", "en": "event registration", "zh-hans": "活动报名"},
}


def _telegram(text):
    req = urllib.request.Request(
        f"https://api.telegram.org/bot{settings.TELEGRAM_BOT_TOKEN}/sendMessage",
        json.dumps({"chat_id": settings.TELEGRAM_CHAT_ID, "text": text}).encode(),
        {"Content-Type": "application/json"},
    )
    urllib.request.urlopen(req, timeout=10).close()


def _attempt(label, fn, *args):
    try:
        fn(*args)
    except Exception as e:  # сбой почты не должен терять уже сохранённую заявку
        # Без traceback: в нём был бы URL с токеном бота.
        log.error("Не удалось отправить уведомление (%s): %s", label, type(e).__name__)


def _hello(name, lang):
    named, plain = HELLO[lang]
    # Точка внутри имени допустима только после инициала: «А.Иванов», но не «site.com».
    ok = len(name) <= 60 and PERSON.fullmatch(name) and not re.search(r"\w{2,}\.\w", name)
    return named.format(name=name) if ok else plain


def _deliver(kind, obj, name, lang):
    fields = [f for f in obj._meta.fields if f.name not in ("id", "status", "manager_comment", "processed", "created_at")]
    lines = [f"{f.verbose_name}: {getattr(obj, f.name)}" for f in fields if getattr(obj, f.name)]
    title = f"Новое на сайте: {TOPICS[kind]['ru']}"
    text = "\n".join([title, "", *lines])
    if settings.MANAGER_EMAILS:
        _attempt("менеджеру", send_mail, title, text, None, settings.MANAGER_EMAILS)
    if settings.TELEGRAM_BOT_TOKEN and settings.TELEGRAM_CHAT_ID:
        _attempt("Telegram", _telegram, text)
    subject, body = THANKS[lang]
    _attempt("отправителю", send_mail, subject, body.format(hello=_hello(name, lang), topic=TOPICS[kind][lang]), None, [obj.email])


def notify(kind, obj, name):
    lang = translation.get_language()
    lang = lang if lang in THANKS else "ru"
    transaction.on_commit(lambda: threading.Thread(target=_deliver, args=(kind, obj, name, lang)).start())
