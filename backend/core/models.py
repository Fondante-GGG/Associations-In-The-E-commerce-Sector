import nh3
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator, RegexValidator
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _, pgettext_lazy
from tinymce.models import HTMLField

LANG_SUFFIXES = ("ru", "ky", "en", "zh_hans")


def max_10mb(f):
    if f.size > 10 * 1024 * 1024:
        raise ValidationError(_("Файл больше 10 МБ."))


IMAGE = {
    "blank": True,
    "validators": [max_10mb, FileExtensionValidator(["jpg", "jpeg", "png", "webp"])],
    "help_text": _("JPG, PNG или WebP до 10 МБ"),
}
phone_validator = RegexValidator(r"^\+?[\d\s()\-]{7,25}$", _("Введите телефон, например +996 700 123 456."))


class CleanBody(models.Model):
    """Очищает HTML во всех языковых версиях поля body."""

    class Meta:
        abstract = True

    def save(self, *args, **kwargs):
        for s in LANG_SUFFIXES:
            name = f"body_{s}"
            if getattr(self, name, None):
                setattr(self, name, nh3.clean(getattr(self, name)))
        super().save(*args, **kwargs)


class Seo(models.Model):
    seo_title = models.CharField(_("SEO-заголовок"), max_length=200, blank=True)
    seo_description = models.CharField(_("SEO-описание"), max_length=300, blank=True)

    class Meta:
        abstract = True


class Page(CleanBody, Seo):
    slug = models.SlugField(pgettext_lazy("slug", "Адрес"), unique=True)
    title = models.CharField(_("Заголовок"), max_length=200)
    lead = models.TextField(_("Вводный абзац"), blank=True)
    body = HTMLField(_("Текст"), blank=True)
    published = models.BooleanField(_("Опубликована"), default=True)

    class Meta:
        verbose_name, verbose_name_plural = _("страница"), _("страницы")

    def __str__(self):
        return self.title


class Direction(CleanBody):
    ICONS = [
        ("scale", _("Весы")), ("graduation", _("Обучение")), ("globe", _("Глобус")), ("truck", _("Доставка")),
        ("card", _("Платежи")), ("chart", _("Аналитика")), ("shield", _("Защита")), ("users", _("Люди")),
    ]
    slug = models.SlugField(pgettext_lazy("slug", "Адрес"), unique=True)
    title = models.CharField(_("Название"), max_length=200)
    summary = models.TextField(_("Коротко"))
    body = HTMLField(_("Текст"), blank=True)
    icon = models.CharField(_("Иконка"), max_length=20, choices=ICONS, default="globe")
    order = models.PositiveIntegerField(_("Порядок"), default=0)

    class Meta:
        verbose_name, verbose_name_plural = _("направление"), _("направления")
        ordering = ["order", "id"]

    def __str__(self):
        return self.title


class MemberCategory(models.Model):
    slug = models.SlugField(pgettext_lazy("slug", "Адрес"), unique=True)
    name = models.CharField(_("Название"), max_length=120)

    class Meta:
        verbose_name, verbose_name_plural = _("категория участников"), _("категории участников")
        ordering = ["id"]

    def __str__(self):
        return self.name


class Member(models.Model):
    slug = models.SlugField(pgettext_lazy("slug", "Адрес"), unique=True)
    name = models.CharField(_("Компания"), max_length=200)
    logo = models.ImageField(_("Логотип"), upload_to="members/", **IMAGE)
    category = models.ForeignKey(MemberCategory, models.PROTECT, verbose_name=_("Категория"), related_name="members")
    description = models.TextField(_("Описание"), blank=True)
    website = models.URLField(_("Сайт"), blank=True)
    joined_at = models.DateField(_("Дата вступления"), default=timezone.localdate)
    published = models.BooleanField(_("Показывать на сайте"), default=True)

    class Meta:
        verbose_name, verbose_name_plural = _("участник"), _("участники")
        ordering = ["name"]

    def __str__(self):
        return self.name


class NewsCategory(models.Model):
    slug = models.SlugField(pgettext_lazy("slug", "Адрес"), unique=True)
    name = models.CharField(_("Название"), max_length=120)

    class Meta:
        verbose_name, verbose_name_plural = _("рубрика новостей"), _("рубрики новостей")
        ordering = ["id"]

    def __str__(self):
        return self.name


class News(CleanBody, Seo):
    class Status(models.TextChoices):
        DRAFT = "draft", _("Черновик")
        PUBLISHED = "published", _("Опубликована")

    slug = models.SlugField(pgettext_lazy("slug", "Адрес"), unique=True)
    title = models.CharField(_("Заголовок"), max_length=250)
    summary = models.TextField(_("Анонс"))
    body = HTMLField(_("Текст"), blank=True)
    cover = models.ImageField(_("Обложка (16:10)"), upload_to="news/", **IMAGE)
    category = models.ForeignKey(NewsCategory, models.PROTECT, verbose_name=_("Рубрика"), related_name="news")
    status = models.CharField(_("Статус"), max_length=10, choices=Status, default=Status.DRAFT)
    published_at = models.DateTimeField(_("Дата публикации"), default=timezone.now)

    class Meta:
        verbose_name, verbose_name_plural = _("новость"), _("новости")
        ordering = ["-published_at"]

    def __str__(self):
        return self.title


class Event(CleanBody):
    slug = models.SlugField(pgettext_lazy("slug", "Адрес"), unique=True)
    title = models.CharField(_("Название"), max_length=250)
    summary = models.TextField(_("Коротко"), blank=True)
    body = HTMLField(_("Программа и описание"), blank=True)
    cover = models.ImageField(_("Обложка (16:10)"), upload_to="events/", **IMAGE)
    starts_at = models.DateTimeField(_("Начало"))
    ends_at = models.DateTimeField(_("Окончание"))
    place = models.CharField(_("Место"), max_length=250)
    capacity = models.PositiveIntegerField(_("Количество мест"), null=True, blank=True, help_text=_("Пусто: без ограничения"))
    registration_open = models.BooleanField(_("Регистрация открыта"), default=True)

    class Meta:
        verbose_name, verbose_name_plural = _("событие"), _("события")
        ordering = ["starts_at"]

    def __str__(self):
        return self.title

    def clean(self):
        if self.starts_at and self.ends_at and self.ends_at < self.starts_at:
            raise ValidationError({"ends_at": _("Окончание раньше начала.")})

    @property
    def seats_left(self):
        if self.capacity is None:
            return None
        return max(0, self.capacity - self.registrations.count())

    @property
    def can_register(self):
        return self.registration_open and self.ends_at > timezone.now() and self.seats_left != 0


class EventRegistration(models.Model):
    event = models.ForeignKey(Event, models.CASCADE, verbose_name=_("Событие"), related_name="registrations")
    name = models.CharField(_("Имя"), max_length=150)
    company = models.CharField(_("Компания"), max_length=200, blank=True)
    email = models.EmailField("Email")
    phone = models.CharField(_("Телефон"), max_length=30, validators=[phone_validator])
    created_at = models.DateTimeField(_("Дата"), auto_now_add=True)

    class Meta:
        verbose_name, verbose_name_plural = _("регистрация на событие"), _("регистрации на события")
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["event", "email"], name="one_registration_per_email")]

    def __str__(self):
        return f"{self.name}: {self.event}"


class Application(models.Model):
    class Status(models.TextChoices):
        NEW = "new", _("Новая")
        IN_PROGRESS = "in_progress", _("В работе")
        ACCEPTED = "accepted", _("Принята")
        REJECTED = "rejected", _("Отклонена")

    company = models.CharField(_("Компания"), max_length=200)
    tax_id = models.CharField(_("ИНН"), max_length=14, validators=[RegexValidator(r"^\d{14}$", _("ИНН состоит из 14 цифр."))])
    contact_name = models.CharField(_("Контактное лицо"), max_length=150)
    email = models.EmailField("Email")
    phone = models.CharField(_("Телефон"), max_length=30, validators=[phone_validator])
    website = models.URLField(_("Сайт"), blank=True)
    category = models.ForeignKey(MemberCategory, models.SET_NULL, verbose_name=_("Категория"), null=True, blank=True)
    message = models.TextField(_("Комментарий"), blank=True, max_length=3000)
    status = models.CharField(_("Статус"), max_length=12, choices=Status, default=Status.NEW)
    manager_comment = models.TextField(_("Комментарий менеджера"), blank=True)
    created_at = models.DateTimeField(_("Дата"), auto_now_add=True)

    class Meta:
        verbose_name, verbose_name_plural = _("заявка на вступление"), _("заявки на вступление")
        ordering = ["-created_at"]

    def __str__(self):
        return self.company


class Message(models.Model):
    name = models.CharField(_("Имя"), max_length=150)
    email = models.EmailField("Email")
    phone = models.CharField(_("Телефон"), max_length=30, blank=True, validators=[phone_validator])
    text = models.TextField(_("Сообщение"), max_length=3000)
    processed = models.BooleanField(_("Обработано"), default=False)
    created_at = models.DateTimeField(_("Дата"), auto_now_add=True)

    class Meta:
        verbose_name, verbose_name_plural = _("сообщение"), _("сообщения")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name}, {self.email}"


class Document(models.Model):
    title = models.CharField(_("Название"), max_length=200)
    file = models.FileField(
        _("Файл"), upload_to="documents/", help_text=_("PDF, DOC, DOCX, XLS или XLSX до 10 МБ"),
        validators=[max_10mb, FileExtensionValidator(["pdf", "doc", "docx", "xls", "xlsx"])],
    )
    order = models.PositiveIntegerField(_("Порядок"), default=0)

    class Meta:
        verbose_name, verbose_name_plural = _("документ"), _("документы")
        ordering = ["order", "id"]

    def __str__(self):
        return self.title


class Leader(models.Model):
    name = models.CharField(_("Имя и фамилия"), max_length=150)
    position = models.CharField(_("Должность"), max_length=200)
    photo = models.ImageField(_("Фото"), upload_to="leaders/", **IMAGE)
    order = models.PositiveIntegerField(_("Порядок"), default=0)

    class Meta:
        verbose_name, verbose_name_plural = _("руководитель"), _("руководство")
        ordering = ["order", "id"]

    def __str__(self):
        return self.name


class SiteSettings(models.Model):
    org_name = models.CharField(_("Название ассоциации"), max_length=200)
    address = models.CharField(_("Адрес"), max_length=250, blank=True)
    work_hours = models.CharField(_("Часы работы"), max_length=150, blank=True)
    phone = models.CharField(_("Телефон"), max_length=50, blank=True)
    email = models.EmailField("Email", blank=True)
    telegram = models.URLField("Telegram", blank=True)
    instagram = models.URLField("Instagram", blank=True)
    facebook = models.URLField("Facebook", blank=True)
    linkedin = models.URLField("LinkedIn", blank=True)
    latitude = models.FloatField(_("Широта"), null=True, blank=True)
    longitude = models.FloatField(_("Долгота"), null=True, blank=True)
    demo_notice = models.BooleanField(
        _("Плашка «демо-данные»"), default=False, help_text=_("Снимите галочку, когда замените примеры на реальные данные")
    )

    class Meta:
        verbose_name = verbose_name_plural = _("настройки сайта")

    def __str__(self):
        return str(_("Настройки сайта"))

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        return cls.objects.prefetch_related("stats").filter(pk=1).first() or cls(pk=1)


class Stat(models.Model):
    settings = models.ForeignKey(SiteSettings, models.CASCADE, related_name="stats")
    value = models.CharField(_("Цифра"), max_length=20)
    label = models.CharField(_("Подпись"), max_length=100)
    order = models.PositiveIntegerField(_("Порядок"), default=0)

    class Meta:
        verbose_name, verbose_name_plural = _("цифра на главной"), _("цифры на главной")
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.value} {self.label}"


class AutoText(models.Model):
    """Текст, который написал автоперевод. Если в записи стоит другой, значит его исправил человек."""

    model = models.CharField(max_length=40)
    object_id = models.BigIntegerField()
    field = models.CharField(max_length=40)
    lang = models.CharField(max_length=10)
    source = models.CharField(max_length=10)
    source_hash = models.CharField(max_length=64)
    text = models.TextField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["model", "object_id", "field", "lang"], name="one_auto_text")]


class TranslationJob(models.Model):
    """Очередь автоперевода."""

    model = models.CharField(max_length=40)
    object_id = models.BigIntegerField()
    source = models.CharField(max_length=10, blank=True)
    attempts = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["model", "object_id"], name="one_job_per_object")]
