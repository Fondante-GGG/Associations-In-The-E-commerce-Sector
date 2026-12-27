from django.core.management.base import BaseCommand
from django.db import transaction

from core import models as m

from ._demo import DOCUMENTS, EVENTS, LEADERS, MEMBERS, NEWS, PAGES, SETTINGS, STATS
from .seed_demo import EMAIL, LEADER_NAME, PHONE, sample_pdf, tr

OLD_ADDRESS = "г. Ош, ул. Мухаммеда Аль Джиннаха, 15/1"
OLD_PRIVACY = "<p>Мы получаем данные, которые вы указываете в формах: имя, компанию, ИНН, email, телефон и текст обращения."


def untouched(obj, **fields):
    """Запись совпадает с примером на всех языках, то есть её никто не правил."""
    return all(m.nh3.clean(getattr(obj, k) or "") == m.nh3.clean(v) for k, v in tr(**fields).items())


def is_sample(document):
    try:
        with document.file.open("rb") as f:
            return f.read() == sample_pdf()
    except OSError:
        return False


class Command(BaseCommand):
    help = "Убирает с сайта нетронутые примеры из seed_demo. Без --apply только показывает, что изменится"

    def add_arguments(self, parser):
        parser.add_argument("--apply", action="store_true", help="выполнить, а не только показать")

    @transaction.atomic
    def handle(self, apply=False, **_):
        self.apply, self.count = apply, 0

        members = {name.lower().replace(" ", "-"): text for name, _, text in MEMBERS}
        for x in m.Member.objects.filter(slug__in=members, published=True):
            if untouched(x, description=members[x.slug]):
                self.change(x, "скрыть", published=False)

        news = {slug: (title, summary, body) for slug, _, title, summary, body in NEWS}
        for x in m.News.objects.filter(slug__in=news, status="published"):
            title, summary, body = news[x.slug]
            if untouched(x, title=title, summary=summary, body=body):
                self.change(x, "снять с публикации", status="draft")

        events = {e[0]: e[5:] for e in EVENTS}
        for x in m.Event.objects.filter(slug__in=events):
            title, summary, place, body = events[x.slug]
            if not untouched(x, title=title, summary=summary, place=place, body=body):
                continue
            if x.registrations.exists():
                self.stdout.write(self.style.WARNING(f"Оставлено, есть записавшиеся: {x}"))
            else:
                self.delete(x)

        for x in m.Leader.objects.filter(photo=""):
            if any(untouched(x, name=LEADER_NAME, position=p) for p in LEADERS):
                self.delete(x)
        for x in m.Document.objects.all():
            if any(untouched(x, title=t) for t in DOCUMENTS) and is_sample(x):
                self.delete(x)
        for x in m.Stat.objects.all():
            if any(x.value == value and untouched(x, label=label) for value, label in STATS):
                self.delete(x)

        site = m.SiteSettings.load()
        if site.phone == PHONE:
            self.change(site, "убрать телефон-пример", phone="")
        if site.email == EMAIL:
            self.change(site, "убрать email-пример", email="")
        if site.address_ru == OLD_ADDRESS:
            self.change(site, "исправить адрес", address_ru=SETTINGS["address"][0])
        if site.demo_notice:
            self.change(site, "снять плашку «демо-данные»", demo_notice=False)

        privacy = m.Page.objects.filter(slug="privacy").first()
        if privacy and (privacy.body_ru or "").startswith(OLD_PRIVACY):
            body = next(p[3] for p in PAGES if p[0] == "privacy")
            self.change(privacy, "обновить текст", **tr(body=body))

        if not self.count:
            self.stdout.write("Нетронутых примеров нет")
        elif apply:
            self.stdout.write(self.style.SUCCESS(f"Готово, изменений: {self.count}"))
        else:
            self.stdout.write(f"Будет изменений: {self.count}. Ничего не изменено, для выполнения добавьте --apply")

    def report(self, obj, action):
        self.count += 1
        self.stdout.write(f"{obj._meta.verbose_name}: {obj}: {action}")

    def change(self, obj, action, **values):
        self.report(obj, action)
        if self.apply:
            for k, v in values.items():
                setattr(obj, k, v)
            obj.save()

    def delete(self, obj):
        self.report(obj, "удалить")
        if self.apply:
            obj.delete()
