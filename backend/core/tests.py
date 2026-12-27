from datetime import timedelta
from io import BytesIO, StringIO
from unittest.mock import patch
from urllib.error import URLError

from django.apps import apps
from django.contrib.auth.models import Group, User
from django.core.cache import cache
from django.core.management import call_command
from django.db import connection
from django.test import TestCase, override_settings
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from openpyxl import load_workbook

from . import autotranslate
from . import models as m
from .notify import _hello

API = "/api/v1"
CONTACT = {"email": "a@example.com", "phone": "+996 700 123 456", "consent": True}
APPLICATION = {**CONTACT, "company": "Test", "tax_id": "12345678901234", "contact_name": "Aida"}


class Base(TestCase):
    def setUp(self):
        cache.clear()

    def post(self, url, data):
        return self.client.post(API + url, data, content_type="application/json")

    def event(self, **kw):
        now = timezone.now()
        return m.Event.objects.create(**{
            "slug": "e", "title": "Форум", "place": "Бишкек",
            "starts_at": now + timedelta(days=1), "ends_at": now + timedelta(days=2), **kw,
        })


class FormTests(Base):
    def test_application_saved(self):
        self.assertEqual(self.post("/applications", APPLICATION).status_code, 201)
        self.assertEqual(m.Application.objects.get().status, "new")

    def test_visitor_cannot_set_status(self):
        self.post("/applications", {**APPLICATION, "status": "accepted", "manager_comment": "x"})
        a = m.Application.objects.get()
        self.assertEqual((a.status, a.manager_comment), ("new", ""))

    def test_invalid_rejected(self):
        for bad in ({"consent": False}, {"tax_id": "123"}, {"phone": "abc"}, {"email": "x"}, {"fax": "bot"}):
            self.assertEqual(self.post("/applications", {**APPLICATION, **bad}).status_code, 400, bad)
            cache.clear()
        self.assertFalse(m.Application.objects.exists())

    def test_throttled(self):
        codes = [self.post("/messages", {}).status_code for _ in range(11)]
        self.assertEqual(codes[-1], 429)

    def test_registration_limits(self):
        self.event(capacity=1)
        data = {**CONTACT, "name": "A"}
        self.assertEqual(self.post("/events/e/registrations", data).status_code, 201)
        self.assertEqual(self.post("/events/e/registrations", {**data, "email": "b@example.com"}).status_code, 400)
        self.assertEqual(m.EventRegistration.objects.count(), 1)

    def test_registration_duplicate_and_past(self):
        e = self.event()
        data = {**CONTACT, "name": "A"}
        self.post("/events/e/registrations", data)
        self.assertEqual(self.post("/events/e/registrations", data).json(), {"email": ["already_registered"]})
        e.starts_at = e.ends_at = timezone.now() - timedelta(days=1)
        e.save()
        self.assertEqual(self.post("/events/e/registrations", {**data, "email": "c@example.com"}).status_code, 400)


class SecurityTests(Base):
    def test_letter_has_no_links_from_visitor(self):
        for name in ("Айгүль Асанова", "А. Иванов", "А.Иванов", "O'Neil-Smith", "李雷"):
            self.assertIn(name, _hello(name, "ru"))
        for name in ("Win http://evil.example", "evil.com", "www.evil.com", "Приз! Жмите", "a\nb", "x" * 61):
            self.assertEqual(_hello(name, "ru"), "Здравствуйте!")

    def test_nul_removed_from_query(self):
        for url in ("/search?q=%00ab", "/members?search=%00a&category=%00", "/news?category=%00"):
            with CaptureQueriesContext(connection) as sql:
                self.assertEqual(self.client.get(API + url).status_code, 200)
            self.assertNotIn("\0", "".join(q["sql"] for q in sql))

    def test_admin_role_cannot_take_over_superuser(self):
        call_command("setup_roles")
        root = User.objects.create_superuser("root", password="x")
        staff = User.objects.create_user("boss", password="x", is_staff=True)
        staff.groups.add(Group.objects.get(name="Администратор"))
        self.client.force_login(staff)
        self.assertEqual(self.client.post(f"/admin/auth/user/{root.pk}/password/", {}).status_code, 403)
        self.assertEqual(self.client.post(f"/admin/auth/user/{root.pk}/delete/", {"post": "yes"}).status_code, 403)
        page = self.client.get(f"/admin/auth/user/{staff.pk}/change/")
        self.assertEqual(page.status_code, 200)
        self.assertNotIn("is_superuser", page.context["adminform"].form.fields)


class ContentTests(Base):
    def test_languages_and_fallback(self):
        m.Direction.objects.create(slug="d", title_ru="Экспорт", title_zh_hans="出口", summary_ru="x")
        get = lambda lang: self.client.get(f"{API}/directions/d?lang={lang}").json()["title"]
        self.assertEqual((get("ru"), get("zh"), get("en")), ("Экспорт", "出口", "Экспорт"))

    def test_drafts_hidden_and_html_cleaned(self):
        c = m.NewsCategory.objects.create(slug="c", name="c")
        n = m.News.objects.create(slug="n", title="t", summary="s", category=c, body_ru="<p>ok</p><script>x</script>")
        self.assertEqual(n.body_ru, "<p>ok</p>")
        self.assertEqual(self.client.get(f"{API}/news/n").status_code, 404)
        m.News.objects.update(status="published")
        self.assertEqual(self.client.get(f"{API}/news/n").status_code, 200)

    def test_demo_and_every_get(self):
        with override_settings(MEDIA_ROOT="/tmp/assoc-test-media"):
            call_command("seed_demo", verbosity=0)
        for url in ("home", "settings", "documents", "leaders", "pages/about", "directions", "members", "news",
                    "events", "events?period=past", "member-categories", "news-categories", "search?q=экспорт"):
            for lang in ("ru", "ky", "en", "zh"):
                sep = "&" if "?" in url else "?"
                self.assertEqual(self.client.get(f"{API}/{url}{sep}lang={lang}").status_code, 200, url)
        self.assertEqual(self.client.get("/api/docs").status_code, 200)


@override_settings(MEDIA_ROOT="/tmp/assoc-test-media")
class CleanDemoTests(Base):
    def setUp(self):
        super().setUp()
        call_command("seed_demo", verbosity=0, stdout=StringIO())

    def clean(self, *args):
        out = StringIO()
        call_command("clean_demo", *args, stdout=out)
        return out.getvalue()

    def test_dry_run_changes_nothing(self):
        self.assertIn("Ничего не изменено", self.clean())
        self.assertEqual((m.Member.objects.filter(published=True).count(), m.Leader.objects.count()), (12, 3))
        self.assertTrue(m.SiteSettings.load().demo_notice)

    def test_samples_removed_and_real_records_kept(self):
        m.News.objects.filter(slug="site-launch").update(title_ru="Мы открылись")
        m.Leader.objects.filter(order=0).update(name_ru="Айгүль Асанова")
        m.SiteSettings.objects.update(phone="+996 700 123 456", address_ru="г. Ош, ул. Мухаммеда Аль Джиннаха, 15/1")
        m.Page.objects.filter(slug="privacy").update(body_ru="<p>Текст юриста</p>")
        event = m.Event.objects.get(slug="ecommerce-forum")
        event.registrations.create(name="A", email="a@example.com", phone="1234567")
        self.clean("--apply")
        self.assertFalse(m.Member.objects.filter(published=True).exists())
        self.assertEqual(m.News.objects.get(status="published").slug, "site-launch")
        self.assertEqual(m.Leader.objects.get().name_ru, "Айгүль Асанова")
        self.assertEqual(m.Event.objects.get(), event)
        self.assertFalse(m.Document.objects.exists() or m.Stat.objects.exists())
        site = m.SiteSettings.load()
        self.assertEqual((site.phone, site.email, site.demo_notice), ("+996 700 123 456", "", False))
        self.assertIn("Али Джиннаха", site.address_ru)
        self.assertEqual(m.Page.objects.get(slug="privacy").body_ru, "<p>Текст юриста</p>")
        self.assertIn("Нетронутых примеров нет", self.clean("--apply"))


class RoleTests(Base):
    def setUp(self):
        super().setUp()
        call_command("setup_roles", verbosity=0)

    def login(self, role):
        u = User.objects.create_user(role, password="x", is_staff=True)
        u.groups.add(Group.objects.get(name=role))
        self.client.force_login(u)

    def code(self, model):
        return self.client.get(f"/admin/core/{model}/").status_code

    def test_editor(self):
        self.login("Редактор")
        self.assertEqual((self.code("news"), self.code("application")), (200, 403))
        self.assertEqual(self.client.get("/admin/core/news/add/").status_code, 200)

    def test_manager(self):
        self.login("Менеджер")
        self.assertEqual((self.code("news"), self.code("application")), (403, 200))
        a = m.Application.objects.create(company="=1+1", tax_id="1" * 14, contact_name="A", email="a@a.kg", phone="1234567")
        r = self.client.post("/admin/core/application/", {"action": "export_xlsx", "_selected_action": [a.pk]})
        cell = load_workbook(BytesIO(r.content)).active["A2"]
        self.assertEqual((cell.value, cell.data_type), ("=1+1", "s"))


class AdminLanguageTests(Base):
    LANGS = {"ru": "Заявки на вступление", "ky": "Мүчөлүккө арыздар", "en": "Membership applications", "zh-hans": "入会申请"}

    def setUp(self):
        super().setUp()
        self.client.force_login(User.objects.create_superuser("root", password="x"))

    def test_switcher_changes_every_page(self):
        call_command("setup_roles", verbosity=0)
        pages = ["/admin/", "/admin/jsi18n/", "/admin/auth/user/add/", "/admin/auth/group/1/change/"]
        pages += [f"/admin/core/{x._meta.model_name}/{end}" for x in apps.get_app_config("core").get_models()
                  if x not in (m.Stat, m.AutoText, m.TranslationJob) for end in ("", "add/")]
        for lang, title in self.LANGS.items():
            r = self.client.post("/admin/language/", {"language": lang, "next": "/admin/"}, follow=True)
            self.assertContains(r, title)
            for url in pages:
                self.assertEqual(self.client.get(url).status_code, 200, (lang, url))

    def test_login_page_and_default(self):
        self.client.logout()
        self.assertContains(self.client.get("/admin/login/", headers={"accept-language": "en"}), "Вход в панель")
        self.client.cookies["django_language"] = "zh-hans"
        self.assertContains(self.client.get("/admin/login/"), "登录网站管理后台")

    def test_admin_language_does_not_affect_api(self):
        m.Direction.objects.create(slug="d", title_ru="Экспорт", title_en="Export", summary_ru="x")
        self.client.cookies["django_language"] = "en"
        self.assertEqual(self.client.get(f"{API}/directions/d").json()["title"], "Экспорт")


def fake_translate(text, source, target, html=False, timeout=0):
    return f"<p>{target}: {text}</p><script>x</script>" if html else f"{target}: {text}"


@override_settings(TRANSLATE_URL="http://translator")
class AutoTranslateTests(Base):
    def setUp(self):
        super().setUp()
        self.client.force_login(User.objects.create_superuser("root", password="x"))
        self.category = m.NewsCategory.objects.create(slug="c", name_ru="c", name_ky="c", name_en="c", name_zh_hans="c")

    def save(self, obj=None, **data):
        fields = [f"{f}_{s}" for f in ("title", "summary", "body", "seo_title", "seo_description") for s in m.LANG_SUFFIXES]
        old = {f: getattr(obj, f) or "" for f in fields} if obj else {}
        form = {"slug": obj.slug if obj else "", "category": self.category.pk, "status": "published",
                "published_at_0": "25.12.2026", "published_at_1": "10:00", **old, **data}
        with patch("core.autotranslate.translate", fake_translate):
            r = self.client.post(f"/admin/core/news/{f'{obj.pk}/change' if obj else 'add'}/", form)
            self.assertEqual(r.status_code, 302, r.context and r.context["errors"])
            call_command("translate_worker", once=True)
        self.assertFalse(m.TranslationJob.objects.exists())
        return m.News.objects.get()

    def test_only_chinese_filled(self):
        n = self.save(title_zh_hans="论坛", summary_zh_hans="简介", body_zh_hans="<p>正文</p>")
        self.assertEqual((n.title_ru, n.title_ky, n.title_en), ("ru: 论坛", "ky: 论坛", "en: 论坛"))
        self.assertEqual((n.title_zh_hans, n.slug), ("论坛", "en"))
        self.assertIn("en: ", n.body_en)
        self.assertNotIn("script", n.body_en)
        self.assertFalse(n.seo_title_ru)

    def test_manual_text_kept_and_auto_text_follows_source(self):
        n = self.save(title_zh_hans="A", summary_zh_hans="S")
        n = self.save(n, title_en="By hand")
        self.assertEqual((n.title_en, n.title_ru), ("By hand", "ru: A"))
        n = self.save(n, title_zh_hans="B")
        self.assertEqual((n.title_en, n.title_ru, n.title_ky), ("By hand", "ru: B", "ky: B"))

    def test_existing_translations_untouched_unless_asked(self):
        full = {f"{f}_{s}": f"{f} {s}" for f in ("title", "summary") for s in m.LANG_SUFFIXES}
        n = self.save(**full)
        n = self.save(n, title_ru="Новое")
        self.assertEqual(n.title_en, "title en")
        n = self.save(n, translate_from="ru")
        self.assertEqual((n.title_en, n.title_ru), ("en: Новое", "Новое"))

    def test_empty_everywhere_is_an_error(self):
        r = self.client.post("/admin/core/newscategory/add/", {})
        self.assertContains(r, "хотя бы на одном языке")

    def test_translator_down_keeps_text_and_job(self):
        with patch("core.autotranslate.translate", side_effect=URLError("down")):
            r = self.client.post("/admin/core/newscategory/add/", {"name_zh_hans": "新闻"})
            self.assertEqual(r.status_code, 302)
            call_command("translate_worker", once=True)
        c = m.NewsCategory.objects.get(name_zh_hans="新闻")
        self.assertEqual((c.name, m.TranslationJob.objects.get().attempts), ("新闻", 0))

    def test_edit_during_translation_wins(self):
        c = m.NewsCategory.objects.create(slug="x", name_zh_hans="新闻")

        def slow(text, source, target, **kw):
            m.NewsCategory.objects.filter(pk=c.pk).update(name_en="Edited")
            return target

        with patch("core.autotranslate.translate", slow):
            autotranslate.enqueue(c)
            call_command("translate_worker", once=True)
        c.refresh_from_db()
        self.assertEqual((c.name_en, c.name_ru), ("Edited", "ru"))

    @override_settings(MEDIA_ROOT="/tmp/assoc-test-media")
    def test_statistics_rows(self):
        call_command("seed_demo", verbosity=0)
        stat = m.Stat.objects.first()
        stat.label_en = ""
        stat.save()
        with patch("core.autotranslate.translate", fake_translate):
            self.assertTrue(autotranslate.enqueue(stat))
            call_command("translate_worker", once=True)
        stat.refresh_from_db()
        self.assertEqual(stat.label_en, f"en: {stat.label_ru}")

    def test_long_slug_is_cut_between_words(self):
        n = self.save(title_en="The association will hold an electronic commerce forum in Osh", summary_en="x")
        self.assertEqual(n.slug, "the-association-will-hold-an-electronic")
