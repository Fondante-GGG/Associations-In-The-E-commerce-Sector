from datetime import timedelta
from io import BytesIO

from django.apps import apps
from django.contrib.auth.models import Group, User
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from openpyxl import load_workbook

from . import models as m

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
                  if x is not m.Stat for end in ("", "add/")]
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
