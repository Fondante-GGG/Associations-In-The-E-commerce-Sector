"""Автоперевод: редактор заполняет один язык, остальные переводит процесс `manage.py translate_worker`.

Тексты, написанные человеком, не перезаписываются: AutoText помнит, какие переводы сделала программа.
"""
import hashlib
import json
import re
import urllib.request
from html import unescape

from django.apps import apps
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from django.utils.html import strip_tags
from modeltranslation.translator import NotRegistered, translator
from tinymce.models import HTMLField

from .models import LANG_SUFFIXES, AutoText, TranslationJob

# Порядок выбора источника, если вручную заполнено несколько языков.
SOURCE_ORDER = ("ru", "en", "zh_hans", "ky")
API_CODES = {"ru": "ru", "ky": "ky", "en": "en", "zh_hans": "zh-Hans"}
# Сокращения, которые переводчик понимает неверно.
GLOSSARY = {"zh_hans": [("电商", "电子商务")], "ru": [(r"\bул\. ?", "улица "), (r"\bг\. ?(?=[А-Я])", "город ")]}


def translated_fields(model):
    try:
        return list(translator.get_options_for_model(model).fields)
    except NotRegistered:
        return []


def plain(value):
    """Текст без разметки: редактор переписывает теги даже без правок, это не должно считаться изменением."""
    return " ".join(unescape(strip_tags(value or "")).split())


def digest(value):
    return hashlib.sha256((value or "").encode()).hexdigest()


def translate(text, source, target, html=False, timeout=600):
    for pattern, repl in GLOSSARY.get(source, []):
        text = re.sub(pattern, repl, text)
    if html and source == "zh_hans":
        # В китайском нет пробелов, и выделение рвёт фразу на куски. Связный перевод важнее жирного шрифта.
        text = re.sub(r"</?(?:strong|b|em|i|u|s|span)\b[^>]*>", "", text)
        text = re.sub(r"(?<=\w)(<a\b)", r" \1", re.sub(r"(</a>)(?=\w)", r"\1 ", text))
    lines = [text] if html else text.splitlines()
    filled = [i for i, line in enumerate(lines) if line.strip()]
    body = {"q": [lines[i] for i in filled], "source": API_CODES[source], "target": API_CODES[target],
            "format": "html" if html else "text"}
    request = urllib.request.Request(
        f"{settings.TRANSLATE_URL}/translate", json.dumps(body).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=timeout) as response:
        result = json.load(response)["translatedText"]
    for i, line in zip(filled, result, strict=True):
        lines[i] = _tidy(line, target)
    return "\n".join(lines)


def _tidy(text, target):
    # Модель иногда зацикливается на одном слове: «открыта открыта открыта».
    text = re.sub(r"\b(\w{3,})(?: \1\b){2,}", r"\1", text)
    if target != "zh_hans":
        text = re.sub(r"。(?=\w)", ". ", text).replace("。", ".").replace("，", ", ")
    return text


def plan(obj, force=""):
    """Что перевести: [(поле, язык источника, [языки])]. force: перевести всё заново с этого языка."""
    known = {(r.field, r.lang): r for r in AutoText.objects.filter(model=obj._meta.model_name, object_id=obj.pk)}
    tasks = []
    for field in translated_fields(type(obj)):
        values = {s: getattr(obj, f"{field}_{s}") or "" for s in LANG_SUFFIXES}
        filled = [s for s in SOURCE_ORDER if plain(values[s])]
        if not filled:
            continue
        if force:
            if force in filled:
                tasks.append((field, force, [s for s in LANG_SUFFIXES if s != force]))
            continue
        auto = {s: known[field, s] for s in filled if (field, s) in known and known[field, s].text == plain(values[s])}
        manual = [s for s in filled if s not in auto]
        used = [r.source for r in auto.values() if r.source in manual]
        source = (used or manual or filled)[0]
        targets = [
            s for s in LANG_SUFFIXES
            if s != source and (s not in filled or s in auto and manual and auto[s].source_hash != digest(values[source]))
        ]
        if targets:
            tasks.append((field, source, targets))
    return tasks


def enqueue(obj, force=""):
    """Ставит запись в очередь, если есть что переводить."""
    if not settings.TRANSLATE_URL or not plan(obj, force):
        return False
    values = {"updated_at": timezone.now(), "attempts": 0}
    if force:
        values["source"] = force
    TranslationJob.objects.update_or_create(model=obj._meta.model_name, object_id=obj.pk, defaults=values)
    return True


def run(job):
    model = apps.get_model("core", job.model)
    obj = model.objects.filter(pk=job.object_id).first()
    if obj:
        done = []
        for field, source, targets in plan(obj, job.source):
            base = model._meta.get_field(field)
            text = getattr(obj, f"{field}_{source}")
            for lang in targets:
                result = translate(text, source, lang, html=isinstance(base, HTMLField))
                if base.max_length and len(result) > base.max_length:
                    result = result[: base.max_length - 1].rstrip() + "…"
                done.append((field, source, text, lang, getattr(obj, f"{field}_{lang}"), result))
        _store(model, obj.pk, done, job.model)
    # Если запись снова сохранили во время перевода, задание остаётся в очереди.
    TranslationJob.objects.filter(pk=job.pk, updated_at=job.updated_at).delete()


@transaction.atomic
def _store(model, pk, done, name):
    obj = model.objects.select_for_update().filter(pk=pk).first()
    if not obj:
        return
    # Пока шёл перевод, редактор мог исправить текст: его правки важнее.
    done = [d for d in done if getattr(obj, f"{d[0]}_{d[1]}") == d[2] and getattr(obj, f"{d[0]}_{d[3]}") == d[4]]
    for field, _, _, lang, _, result in done:
        setattr(obj, f"{field}_{lang}", result)
    obj.save()
    for field, source, text, lang, _, _ in done:
        AutoText.objects.filter(model=name, object_id=pk, field=field, lang=source).delete()
        AutoText.objects.update_or_create(
            model=name, object_id=pk, field=field, lang=lang,
            defaults={"source": source, "source_hash": digest(text), "text": plain(getattr(obj, f"{field}_{lang}"))},
        )
