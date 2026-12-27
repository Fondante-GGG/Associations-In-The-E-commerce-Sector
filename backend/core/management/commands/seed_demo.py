from datetime import timedelta

from django.core.files.base import ContentFile
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from core import models as m

from ._demo import CATEGORIES, DIRECTIONS, DOCUMENTS, EVENTS, LEADERS, MEMBERS, NEWS, NEWS_CATEGORIES, PAGES, SETTINGS, STATS

PHONE, EMAIL = "+996 (312) 555-000", "info@example.kg"
LEADER_NAME = ("Имя Фамилия", "Аты-жөнү", "Full name", "姓名")
SUFFIXES = ("ru", "ky", "en", "zh_hans")


def tr(**fields):
    """title=(ru, ky, en, zh) -> title_ru=..., title_ky=... Списки превращаются в абзацы, готовые теги остаются как есть."""
    out = {}
    for name, values in fields.items():
        for suffix, value in zip(SUFFIXES, values, strict=True):
            out[f"{name}_{suffix}"] = "".join(p if p.startswith("<") else f"<p>{p}</p>" for p in value) if isinstance(value, list) else value
    return out


def sample_pdf():
    objs = [
        b"<</Type/Catalog/Pages 2 0 R>>", b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
        b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
        b"<</Length 58>>stream\nBT /F1 24 Tf 72 740 Td (Sample document. Replace me.) Tj ET\nendstream",
        b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>",
    ]
    out, offsets = b"%PDF-1.4\n", []
    for i, o in enumerate(objs, 1):
        offsets.append(len(out))
        out += b"%d 0 obj" % i + o + b"endobj\n"
    xref = len(out)
    out += b"xref\n0 6\n0000000000 65535 f \n" + b"".join(b"%010d 00000 n \n" % o for o in offsets)
    return out + b"trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % xref


class Command(BaseCommand):
    help = "Наполняет пустую базу примерами на четырёх языках"

    @transaction.atomic
    def handle(self, **_):
        call_command("setup_roles")
        if m.SiteSettings.objects.exists():
            self.stdout.write("База уже наполнена, примеры не добавлены")
            return
        today = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)

        site = m.SiteSettings.objects.create(
            phone=PHONE, email=EMAIL, latitude=40.5122466, longitude=72.8053418,
            demo_notice=True, **tr(**SETTINGS),
        )
        for i, (value, label) in enumerate(STATS):
            m.Stat.objects.create(settings=site, value=value, order=i, **tr(label=label))
        for i, (slug, icon, title, summary, body) in enumerate(DIRECTIONS):
            m.Direction.objects.create(slug=slug, icon=icon, order=i, **tr(title=title, summary=summary, body=body))
        cats = {s: m.MemberCategory.objects.create(slug=s, **tr(name=n)) for s, n in CATEGORIES}
        for i, (name, cat, text) in enumerate(MEMBERS):
            m.Member.objects.create(
                slug=name.lower().replace(" ", "-"), name=name, category=cats[cat],
                joined_at=(today - timedelta(days=30 * (i + 1))).date(), **tr(description=text),
            )
        rubrics = {s: m.NewsCategory.objects.create(slug=s, **tr(name=n)) for s, n in NEWS_CATEGORIES}
        for i, (slug, cat, title, summary, body) in enumerate(NEWS):
            m.News.objects.create(
                slug=slug, category=rubrics[cat], status="published",
                published_at=today - timedelta(days=6 * i + 1, hours=-10), **tr(title=title, summary=summary, body=body),
            )
        for slug, day, start, hours, capacity, title, summary, place, body in EVENTS:
            begin = today + timedelta(days=day, hours=start)
            m.Event.objects.create(
                slug=slug, starts_at=begin, ends_at=begin + timedelta(hours=hours), capacity=capacity,
                registration_open=day > 0, **tr(title=title, summary=summary, place=place, body=body),
            )
        for slug, title, lead, body in PAGES:
            m.Page.objects.create(slug=slug, **tr(title=title, lead=lead, body=body))
        for i, position in enumerate(LEADERS):
            m.Leader.objects.create(order=i, **tr(name=LEADER_NAME, position=position))
        for i, title in enumerate(DOCUMENTS):
            m.Document.objects.create(order=i, file=ContentFile(sample_pdf(), "sample.pdf"), **tr(title=title))
        self.stdout.write("Примеры добавлены")
