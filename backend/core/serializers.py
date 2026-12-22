import json
import urllib.parse
import urllib.request

from django.conf import settings
from rest_framework import serializers

from . import models as m


class RelativeFile(serializers.FileField):
    """Относительный URL: фронтенд отдаёт /media со своего домена."""

    def to_representation(self, value):
        return value.url if value else None


class CategorySerializer(serializers.Serializer):
    slug = serializers.CharField()
    name = serializers.CharField()


class PageSerializer(serializers.ModelSerializer):
    class Meta:
        model = m.Page
        fields = ["slug", "title", "lead", "body", "seo_title", "seo_description"]


class DirectionListSerializer(serializers.ModelSerializer):
    class Meta:
        model = m.Direction
        fields = ["slug", "title", "summary", "icon"]


class DirectionSerializer(DirectionListSerializer):
    class Meta(DirectionListSerializer.Meta):
        fields = [*DirectionListSerializer.Meta.fields, "body"]


class MemberSerializer(serializers.ModelSerializer):
    category = CategorySerializer()
    logo = RelativeFile()

    class Meta:
        model = m.Member
        fields = ["slug", "name", "logo", "category", "description", "website", "joined_at"]


class NewsListSerializer(serializers.ModelSerializer):
    category = CategorySerializer()
    cover = RelativeFile()

    class Meta:
        model = m.News
        fields = ["slug", "title", "summary", "cover", "category", "published_at"]


class NewsSerializer(NewsListSerializer):
    class Meta(NewsListSerializer.Meta):
        fields = [*NewsListSerializer.Meta.fields, "body", "seo_title", "seo_description"]


class EventListSerializer(serializers.ModelSerializer):
    cover = RelativeFile()
    seats_left = serializers.IntegerField(allow_null=True)
    can_register = serializers.BooleanField()

    class Meta:
        model = m.Event
        fields = ["slug", "title", "summary", "cover", "starts_at", "ends_at", "place", "seats_left", "can_register"]


class EventSerializer(EventListSerializer):
    class Meta(EventListSerializer.Meta):
        fields = [*EventListSerializer.Meta.fields, "body"]


class DocumentSerializer(serializers.ModelSerializer):
    file = RelativeFile()
    size = serializers.SerializerMethodField()

    class Meta:
        model = m.Document
        fields = ["title", "file", "size"]

    def get_size(self, obj) -> int:
        try:
            return obj.file.size
        except OSError:
            return 0


class LeaderSerializer(serializers.ModelSerializer):
    photo = RelativeFile()

    class Meta:
        model = m.Leader
        fields = ["name", "position", "photo"]


class StatSerializer(serializers.ModelSerializer):
    class Meta:
        model = m.Stat
        fields = ["value", "label"]


class SettingsSerializer(serializers.ModelSerializer):
    stats = serializers.SerializerMethodField()

    class Meta:
        model = m.SiteSettings
        exclude = ["id"] + [f"{f}_{s}" for f in ("org_name", "address", "work_hours") for s in m.LANG_SUFFIXES]

    def get_stats(self, obj) -> list[dict]:
        return StatSerializer(obj.stats.all(), many=True).data if obj.org_name else []


class FormSerializer(serializers.ModelSerializer):
    """Общая защита публичных форм: согласие, honeypot и (если настроена) Turnstile."""

    consent = serializers.BooleanField(write_only=True)
    fax = serializers.CharField(write_only=True, required=False, allow_blank=True)
    captcha = serializers.CharField(write_only=True, required=False, allow_blank=True)

    def validate_consent(self, value):
        if not value:
            raise serializers.ValidationError("consent_required", code="consent_required")
        return value

    def validate(self, data):
        data.pop("consent", None)
        if data.pop("fax", ""):
            raise serializers.ValidationError("spam")
        token = data.pop("captcha", "")
        if settings.TURNSTILE_SECRET and not self._captcha_ok(token):
            raise serializers.ValidationError({"captcha": ["captcha_failed"]})
        return data

    @staticmethod
    def _captcha_ok(token):
        body = urllib.parse.urlencode({"secret": settings.TURNSTILE_SECRET, "response": token}).encode()
        try:
            with urllib.request.urlopen("https://challenges.cloudflare.com/turnstile/v0/siteverify", body, timeout=8) as r:
                return bool(json.load(r).get("success"))
        except OSError:
            return False


FORM_EXTRA = ["consent", "fax", "captcha"]


class ApplicationSerializer(FormSerializer):
    category = serializers.SlugRelatedField(slug_field="slug", queryset=m.MemberCategory.objects.all(), required=False, allow_null=True)

    class Meta:
        model = m.Application
        fields = ["company", "tax_id", "contact_name", "email", "phone", "website", "category", "message", *FORM_EXTRA]


class MessageSerializer(FormSerializer):
    class Meta:
        model = m.Message
        fields = ["name", "email", "phone", "text", *FORM_EXTRA]


class RegistrationSerializer(FormSerializer):
    class Meta:
        model = m.EventRegistration
        fields = ["name", "company", "email", "phone", *FORM_EXTRA]
