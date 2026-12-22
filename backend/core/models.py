import nh3
from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator, RegexValidator
from django.db import models
from django.utils import timezone
from tinymce.models import HTMLField

LANG_SUFFIXES = ("ru", "ky", "en", "zh_hans")


def max_10mb(f):
    if f.size > 10 * 1024 * 1024:
        raise ValidationError("Файл больше 10 МБ.")


IMAGE = {
    "blank": True,
    "validators": [max_10mb, FileExtensionValidator(["jpg", "jpeg", "png", "webp"])],
    "help_text": "JPG, PNG или WebP до 10 МБ",
}
phone_validator = RegexValidator(r"^\+?[\d\s()\-]{7,25}$", "Введите телефон, например +996 700 123 456.")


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
    seo_title = models.CharField("SEO-заголовок", max_length=200, blank=True)
    seo_description = models.CharField("SEO-описание", max_length=300, blank=True)

    class Meta:
        abstract = True


class Page(CleanBody, Seo):
    slug = models.SlugField("Адрес", unique=True)
    title = models.CharField("Заголовок", max_length=200)
    lead = models.TextField("Вводный абзац", blank=True)
    body = HTMLField("Текст", blank=True)
    published = models.BooleanField("Опубликована", default=True)

    class Meta:
        verbose_name, verbose_name_plural = "страница", "страницы"

    def __str__(self):
        return self.title


class Direction(CleanBody):
    ICONS = [
        ("scale", "Весы"), ("graduation", "Обучение"), ("globe", "Глобус"), ("truck", "Доставка"),
        ("card", "Платежи"), ("chart", "Аналитика"), ("shield", "Защита"), ("users", "Люди"),
    ]
    slug = models.SlugField("Адрес", unique=True)
    title = models.CharField("Название", max_length=200)
    summary = models.TextField("Коротко")
    body = HTMLField("Текст", blank=True)
    icon = models.CharField("Иконка", max_length=20, choices=ICONS, default="globe")
    order = models.PositiveIntegerField("Порядок", default=0)

    class Meta:
        verbose_name, verbose_name_plural = "направление", "направления"
        ordering = ["order", "id"]

    def __str__(self):
        return self.title


class MemberCategory(models.Model):
    slug = models.SlugField("Адрес", unique=True)
    name = models.CharField("Название", max_length=120)

    class Meta:
        verbose_name, verbose_name_plural = "категория участников", "категории участников"
        ordering = ["id"]

    def __str__(self):
        return self.name


class Member(models.Model):
    slug = models.SlugField("Адрес", unique=True)
    name = models.CharField("Компания", max_length=200)
    logo = models.ImageField("Логотип", upload_to="members/", **IMAGE)
    category = models.ForeignKey(MemberCategory, models.PROTECT, verbose_name="Категория", related_name="members")
    description = models.TextField("Описание", blank=True)
    website = models.URLField("Сайт", blank=True)
    joined_at = models.DateField("Дата вступления", default=timezone.localdate)
    published = models.BooleanField("Показывать на сайте", default=True)

    class Meta:
        verbose_name, verbose_name_plural = "участник", "участники"
        ordering = ["name"]

    def __str__(self):
        return self.name


class NewsCategory(models.Model):
    slug = models.SlugField("Адрес", unique=True)
    name = models.CharField("Название", max_length=120)

    class Meta:
        verbose_name, verbose_name_plural = "рубрика новостей", "рубрики новостей"
        ordering = ["id"]

    def __str__(self):
        return self.name


class News(CleanBody, Seo):
    class Status(models.TextChoices):
        DRAFT = "draft", "Черновик"
        PUBLISHED = "published", "Опубликована"

    slug = models.SlugField("Адрес", unique=True)
    title = models.CharField("Заголовок", max_length=250)
    summary = models.TextField("Анонс")
    body = HTMLField("Текст", blank=True)
    cover = models.ImageField("Обложка (16:10)", upload_to="news/", **IMAGE)
    category = models.ForeignKey(NewsCategory, models.PROTECT, verbose_name="Рубрика", related_name="news")
    status = models.CharField("Статус", max_length=10, choices=Status, default=Status.DRAFT)
    published_at = models.DateTimeField("Дата публикации", default=timezone.now)

    class Meta:
        verbose_name, verbose_name_plural = "новость", "новости"
        ordering = ["-published_at"]

    def __str__(self):
        return self.title


class Event(CleanBody):
    slug = models.SlugField("Адрес", unique=True)
    title = models.CharField("Название", max_length=250)
    summary = models.TextField("Коротко", blank=True)
    body = HTMLField("Программа и описание", blank=True)
    cover = models.ImageField("Обложка (16:10)", upload_to="events/", **IMAGE)
    starts_at = models.DateTimeField("Начало")
    ends_at = models.DateTimeField("Окончание")
    place = models.CharField("Место", max_length=250)
    capacity = models.PositiveIntegerField("Количество мест", null=True, blank=True, help_text="Пусто: без ограничения")
    registration_open = models.BooleanField("Регистрация открыта", default=True)

    class Meta:
        verbose_name, verbose_name_plural = "событие", "события"
        ordering = ["starts_at"]

    def __str__(self):
        return self.title

    def clean(self):
        if self.starts_at and self.ends_at and self.ends_at < self.starts_at:
            raise ValidationError({"ends_at": "Окончание раньше начала."})

    @property
    def seats_left(self):
        if self.capacity is None:
            return None
        return max(0, self.capacity - self.registrations.count())

    @property
    def can_register(self):
        return self.registration_open and self.ends_at > timezone.now() and self.seats_left != 0


class EventRegistration(models.Model):
    event = models.ForeignKey(Event, models.CASCADE, verbose_name="Событие", related_name="registrations")
    name = models.CharField("Имя", max_length=150)
    company = models.CharField("Компания", max_length=200, blank=True)
    email = models.EmailField("Email")
    phone = models.CharField("Телефон", max_length=30, validators=[phone_validator])
    created_at = models.DateTimeField("Дата", auto_now_add=True)

    class Meta:
        verbose_name, verbose_name_plural = "регистрация на событие", "регистрации на события"
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["event", "email"], name="one_registration_per_email")]

    def __str__(self):
        return f"{self.name}: {self.event}"


class Application(models.Model):
    class Status(models.TextChoices):
        NEW = "new", "Новая"
        IN_PROGRESS = "in_progress", "В работе"
        ACCEPTED = "accepted", "Принята"
        REJECTED = "rejected", "Отклонена"

    company = models.CharField("Компания", max_length=200)
    tax_id = models.CharField("ИНН", max_length=14, validators=[RegexValidator(r"^\d{14}$", "ИНН состоит из 14 цифр.")])
    contact_name = models.CharField("Контактное лицо", max_length=150)
    email = models.EmailField("Email")
    phone = models.CharField("Телефон", max_length=30, validators=[phone_validator])
    website = models.URLField("Сайт", blank=True)
    category = models.ForeignKey(MemberCategory, models.SET_NULL, verbose_name="Категория", null=True, blank=True)
    message = models.TextField("Комментарий", blank=True, max_length=3000)
    status = models.CharField("Статус", max_length=12, choices=Status, default=Status.NEW)
    manager_comment = models.TextField("Комментарий менеджера", blank=True)
    created_at = models.DateTimeField("Дата", auto_now_add=True)

    class Meta:
        verbose_name, verbose_name_plural = "заявка на вступление", "заявки на вступление"
        ordering = ["-created_at"]

    def __str__(self):
        return self.company


class Message(models.Model):
    name = models.CharField("Имя", max_length=150)
    email = models.EmailField("Email")
    phone = models.CharField("Телефон", max_length=30, blank=True, validators=[phone_validator])
    text = models.TextField("Сообщение", max_length=3000)
    processed = models.BooleanField("Обработано", default=False)
    created_at = models.DateTimeField("Дата", auto_now_add=True)

    class Meta:
        verbose_name, verbose_name_plural = "сообщение", "сообщения"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name}, {self.email}"


class Document(models.Model):
    title = models.CharField("Название", max_length=200)
    file = models.FileField(
        "Файл", upload_to="documents/", help_text="PDF, DOC, DOCX, XLS или XLSX до 10 МБ",
        validators=[max_10mb, FileExtensionValidator(["pdf", "doc", "docx", "xls", "xlsx"])],
    )
    order = models.PositiveIntegerField("Порядок", default=0)

    class Meta:
        verbose_name, verbose_name_plural = "документ", "документы"
        ordering = ["order", "id"]

    def __str__(self):
        return self.title


class Leader(models.Model):
    name = models.CharField("Имя и фамилия", max_length=150)
    position = models.CharField("Должность", max_length=200)
    photo = models.ImageField("Фото", upload_to="leaders/", **IMAGE)
    order = models.PositiveIntegerField("Порядок", default=0)

    class Meta:
        verbose_name, verbose_name_plural = "руководитель", "руководство"
        ordering = ["order", "id"]

    def __str__(self):
        return self.name


class SiteSettings(models.Model):
    org_name = models.CharField("Название ассоциации", max_length=200)
    address = models.CharField("Адрес", max_length=250, blank=True)
    work_hours = models.CharField("Часы работы", max_length=150, blank=True)
    phone = models.CharField("Телефон", max_length=50, blank=True)
    email = models.EmailField("Email", blank=True)
    telegram = models.URLField("Telegram", blank=True)
    instagram = models.URLField("Instagram", blank=True)
    facebook = models.URLField("Facebook", blank=True)
    linkedin = models.URLField("LinkedIn", blank=True)
    latitude = models.FloatField("Широта", null=True, blank=True)
    longitude = models.FloatField("Долгота", null=True, blank=True)
    demo_notice = models.BooleanField(
        "Плашка «демо-данные»", default=False, help_text="Снимите галочку, когда замените примеры на реальные данные"
    )

    class Meta:
        verbose_name = verbose_name_plural = "настройки сайта"

    def __str__(self):
        return "Настройки сайта"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    @classmethod
    def load(cls):
        return cls.objects.prefetch_related("stats").filter(pk=1).first() or cls(pk=1)


class Stat(models.Model):
    settings = models.ForeignKey(SiteSettings, models.CASCADE, related_name="stats")
    value = models.CharField("Цифра", max_length=20)
    label = models.CharField("Подпись", max_length=100)
    order = models.PositiveIntegerField("Порядок", default=0)

    class Meta:
        verbose_name, verbose_name_plural = "цифра на главной", "цифры на главной"
        ordering = ["order", "id"]

    def __str__(self):
        return f"{self.value} {self.label}"
