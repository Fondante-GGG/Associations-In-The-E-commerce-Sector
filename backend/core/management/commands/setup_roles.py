from django.contrib.auth.models import Group, Permission
from django.core.management.base import BaseCommand
from django.utils.translation import gettext_noop

EDITOR = ["page", "direction", "membercategory", "member", "newscategory", "news", "event", "document", "leader"]
MANAGER = ["application", "message", "eventregistration"]


class Command(BaseCommand):
    help = "Создаёт роли Редактор, Менеджер и Администратор"

    def handle(self, **_):
        core = Permission.objects.filter(content_type__app_label="core")
        roles = {
            gettext_noop("Редактор"): core.filter(content_type__model__in=EDITOR),
            gettext_noop("Менеджер"): core.filter(content_type__model__in=MANAGER) | core.filter(codename="view_event"),
            gettext_noop("Администратор"): Permission.objects.filter(content_type__app_label__in=["core", "auth", "admin"]),
        }
        for name, perms in roles.items():
            Group.objects.get_or_create(name=name)[0].permissions.set(perms)
        self.stdout.write("Роли готовы")
