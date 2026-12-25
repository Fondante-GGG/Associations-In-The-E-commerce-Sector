from django.contrib import admin
from django.contrib.admin.models import LogEntry
from django.contrib.auth.admin import GroupAdmin, UserAdmin
from django.contrib.auth.models import Group, User
from django.http import HttpResponse
from django.utils import timezone
from django.utils.html import format_html
from django.utils.translation import gettext, gettext_lazy as _
from openpyxl import Workbook

from . import models as m

LANG_TABS = [("ru", "Русский"), ("ky", "Кыргызча"), ("en", "English"), ("zh_hans", "中文")]


@admin.action(description=_("Выгрузить выбранное в Excel"), permissions=["view"])
def export_xlsx(modeladmin, request, queryset):
    fields = [f for f in modeladmin.model._meta.fields if f.name != "id"]
    book = Workbook()
    sheet = book.active
    sheet.append([str(f.verbose_name).capitalize() for f in fields])
    for obj in queryset:
        row = []
        for f in fields:
            value = getattr(obj, f"get_{f.name}_display")() if f.choices else getattr(obj, f.name)
            if hasattr(value, "astimezone"):
                value = timezone.localtime(value).strftime("%d.%m.%Y %H:%M")
            row.append("" if value is None else str(value))
        sheet.append(row)
        # Текст посетителя не должен выполниться как формула Excel.
        for cell in sheet[sheet.max_row]:
            cell.data_type = "s"
    for col in sheet.columns:
        sheet.column_dimensions[col[0].column_letter].width = min(50, max(len(str(c.value or "")) for c in col) + 2)
    response = HttpResponse(content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    response["Content-Disposition"] = f'attachment; filename="{modeladmin.model._meta.model_name}-{timezone.localdate()}.xlsx"'
    book.save(response)
    return response


class LangTabsAdmin(admin.ModelAdmin):
    """Вкладка «Основное» и по вкладке на каждый язык."""

    main = ()
    translated = ()

    def get_fieldsets(self, request, obj=None):
        tabs = [(name, {"fields": [f"{f}_{code}" for f in self.translated]}) for code, name in LANG_TABS]
        return [(_("Основное"), {"fields": self.main}), *tabs] if self.main else tabs


def thumb(field, label):
    @admin.display(description=label)
    def show(self, obj):
        f = getattr(obj, field)
        return format_html('<img src="{}" style="height:40px;border-radius:4px" alt="">', f.url) if f else _("нет")

    return show


@admin.register(m.Page)
class PageAdmin(LangTabsAdmin):
    main, translated = ("slug", "published"), ("title", "lead", "body", "seo_title", "seo_description")
    list_display = ("title", "slug", "published")
    prepopulated_fields = {"slug": ("title_ru",)}


@admin.register(m.Direction)
class DirectionAdmin(LangTabsAdmin):
    main, translated = ("slug", "icon", "order"), ("title", "summary", "body")
    list_display = ("title", "icon", "order")
    list_editable = ("order",)
    prepopulated_fields = {"slug": ("title_ru",)}


@admin.register(m.MemberCategory, m.NewsCategory)
class CategoryAdmin(LangTabsAdmin):
    main, translated = ("slug",), ("name",)
    list_display = ("name", "slug")
    prepopulated_fields = {"slug": ("name_ru",)}


@admin.register(m.Member)
class MemberAdmin(LangTabsAdmin):
    main = ("name", "slug", "category", "logo", "website", "joined_at", "published")
    translated = ("description",)
    list_display = ("name", "logo_preview", "category", "joined_at", "published")
    list_filter = ("category", "published")
    list_editable = ("published",)
    search_fields = ("name", "description_ru")
    prepopulated_fields = {"slug": ("name",)}
    logo_preview = thumb("logo", _("Логотип"))


@admin.register(m.News)
class NewsAdmin(LangTabsAdmin):
    main = ("slug", "category", "cover", "status", "published_at")
    translated = ("title", "summary", "body", "seo_title", "seo_description")
    list_display = ("title", "cover_preview", "category", "status", "published_at")
    list_filter = ("status", "category", "published_at")
    search_fields = ("title_ru", "title_ky", "title_en", "title_zh_hans")
    prepopulated_fields = {"slug": ("title_ru",)}
    date_hierarchy = "published_at"
    cover_preview = thumb("cover", _("Обложка"))


@admin.register(m.Event)
class EventAdmin(LangTabsAdmin):
    main = ("slug", "cover", "starts_at", "ends_at", "capacity", "registration_open")
    translated = ("title", "summary", "place", "body")
    list_display = ("title", "starts_at", "place", "registered", "registration_open")
    list_filter = ("registration_open", "starts_at")
    search_fields = ("title_ru",)
    prepopulated_fields = {"slug": ("title_ru",)}

    @admin.display(description=_("Записалось"))
    def registered(self, obj):
        return f"{obj.registrations.count()} / {obj.capacity or '∞'}"


@admin.register(m.EventRegistration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display = ("name", "company", "event", "email", "phone", "created_at")
    list_filter = ("event", "created_at")
    search_fields = ("name", "company", "email", "phone")
    actions = [export_xlsx]


@admin.register(m.Application)
class ApplicationAdmin(admin.ModelAdmin):
    list_display = ("company", "status_badge", "contact_name", "phone", "email", "category", "created_at")
    list_filter = ("status", "category", "created_at")
    search_fields = ("company", "tax_id", "contact_name", "email", "phone")
    readonly_fields = ("created_at",)
    fieldsets = (
        (_("Обработка"), {"fields": ("status", "manager_comment", "created_at")}),
        (_("Заявка"), {"fields": ("company", "tax_id", "category", "website", "contact_name", "email", "phone", "message")}),
    )
    actions = [export_xlsx]

    @admin.display(description=_("Статус"), ordering="status")
    def status_badge(self, obj):
        return format_html('<span class="st st-{}">{}</span>', obj.status, obj.get_status_display())


@admin.register(m.Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("name", "email", "phone", "created_at", "processed")
    list_filter = ("processed", "created_at")
    list_editable = ("processed",)
    search_fields = ("name", "email", "text")
    actions = [export_xlsx]


@admin.register(m.Document)
class DocumentAdmin(LangTabsAdmin):
    main, translated = ("file", "order"), ("title",)
    list_display = ("title", "file", "order")
    list_editable = ("order",)


@admin.register(m.Leader)
class LeaderAdmin(LangTabsAdmin):
    main, translated = ("photo", "order"), ("name", "position")
    list_display = ("name", "position", "order")
    list_editable = ("order",)


class StatInline(admin.TabularInline):
    model = m.Stat
    extra = 0
    fields = ("value", *(f"label_{code}" for code, name in LANG_TABS), "order")


@admin.register(m.SiteSettings)
class SettingsAdmin(LangTabsAdmin):
    main = ("phone", "email", "telegram", "instagram", "facebook", "linkedin", "latitude", "longitude", "demo_notice")
    translated = ("org_name", "address", "work_hours")
    inlines = [StatInline]

    def has_add_permission(self, request):
        return super().has_add_permission(request) and not m.SiteSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(LogEntry)
class LogAdmin(admin.ModelAdmin):
    list_display = ("action_time", "user", "content_type", "object_repr", "action_flag")
    list_filter = ("action_flag", "content_type", "user")

    def has_add_permission(self, request):
        return False

    has_change_permission = has_delete_permission = lambda self, request, obj=None: False


PERMISSIONS = {"add": _("добавление"), "change": _("изменение"), "delete": _("удаление"), "view": _("просмотр")}


def permission_label(p):
    return f"{p.content_type.name}: {PERMISSIONS.get(p.codename.split('_')[0], p.name)}"


class RoleFilter(admin.RelatedFieldListFilter):
    def field_choices(self, field, request, model_admin):
        return [(pk, gettext(name)) for pk, name in super().field_choices(field, request, model_admin)]


class TranslatedChoices:
    """Права и роли хранятся в базе одним текстом, поэтому переводим их при показе."""

    def formfield_for_manytomany(self, db_field, request=None, **kwargs):
        field = super().formfield_for_manytomany(db_field, request, **kwargs)
        if db_field.name in ("permissions", "user_permissions"):
            field.label_from_instance = permission_label
        elif db_field.name == "groups":
            field.label_from_instance = lambda group: gettext(group.name)
        return field


admin.site.unregister([User, Group])


@admin.register(User)
class SiteUserAdmin(TranslatedChoices, UserAdmin):
    list_filter = ("is_staff", "is_superuser", "is_active", ("groups", RoleFilter))


@admin.register(Group)
class SiteGroupAdmin(TranslatedChoices, GroupAdmin):
    list_display = ("title",)

    @admin.display(description=_("Название"), ordering="name")
    def title(self, obj):
        return gettext(obj.name)
