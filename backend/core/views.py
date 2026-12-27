from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import generics, serializers
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from . import models as m
from . import serializers as s
from .notify import notify


class Pages(PageNumberPagination):
    page_size = 9
    page_size_query_param = "page_size"
    max_page_size = 100


def query(request, name):
    """Параметр адреса без NUL: PostgreSQL отвечает на такой символ ошибкой."""
    return request.query_params.get(name, "").replace("\0", "").strip()


def published_news():
    return m.News.objects.filter(status="published", published_at__lte=timezone.now()).select_related("category")


def published_members():
    return m.Member.objects.filter(published=True).select_related("category")


def upcoming_events():
    return m.Event.objects.filter(ends_at__gte=timezone.now())


class HomeView(APIView):
    @extend_schema(responses=dict)
    def get(self, request):
        return Response({
            "stats": s.SettingsSerializer(m.SiteSettings.load()).data["stats"],
            "directions": s.DirectionListSerializer(m.Direction.objects.all()[:6], many=True).data,
            "members": s.MemberSerializer(published_members()[:10], many=True).data,
            "news": s.NewsListSerializer(published_news()[:3], many=True).data,
            "events": s.EventListSerializer(upcoming_events()[:2], many=True).data,
        })


class SettingsView(APIView):
    @extend_schema(responses=s.SettingsSerializer)
    def get(self, request):
        return Response(s.SettingsSerializer(m.SiteSettings.load()).data)


class PageView(generics.RetrieveAPIView):
    queryset = m.Page.objects.filter(published=True)
    serializer_class = s.PageSerializer
    lookup_field = "slug"


class DocumentsView(generics.ListAPIView):
    queryset = m.Document.objects.all()
    serializer_class = s.DocumentSerializer


class LeadersView(generics.ListAPIView):
    queryset = m.Leader.objects.all()
    serializer_class = s.LeaderSerializer


class DirectionsView(generics.ListAPIView):
    queryset = m.Direction.objects.all()
    serializer_class = s.DirectionListSerializer


class DirectionView(generics.RetrieveAPIView):
    queryset = m.Direction.objects.all()
    serializer_class = s.DirectionSerializer
    lookup_field = "slug"


class MemberCategoriesView(generics.ListAPIView):
    queryset = m.MemberCategory.objects.all()
    serializer_class = s.CategorySerializer


@extend_schema(parameters=[OpenApiParameter("search"), OpenApiParameter("category")])
class MembersView(generics.ListAPIView):
    serializer_class = s.MemberSerializer
    pagination_class = Pages

    def get_queryset(self):
        qs = published_members()
        if cat := query(self.request, "category"):
            qs = qs.filter(category__slug=cat)
        if q := query(self.request, "search")[:100]:
            qs = qs.filter(Q(name__icontains=q) | Q(description__icontains=q))
        return qs


class MemberView(generics.RetrieveAPIView):
    serializer_class = s.MemberSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return published_members()


class NewsCategoriesView(generics.ListAPIView):
    queryset = m.NewsCategory.objects.all()
    serializer_class = s.CategorySerializer


@extend_schema(parameters=[OpenApiParameter("category")])
class NewsListView(generics.ListAPIView):
    serializer_class = s.NewsListSerializer
    pagination_class = Pages

    def get_queryset(self):
        qs = published_news()
        if cat := query(self.request, "category"):
            qs = qs.filter(category__slug=cat)
        return qs


class NewsView(generics.RetrieveAPIView):
    serializer_class = s.NewsSerializer
    lookup_field = "slug"

    def get_queryset(self):
        return published_news()


@extend_schema(parameters=[OpenApiParameter("period", enum=["upcoming", "past"])])
class EventsView(generics.ListAPIView):
    serializer_class = s.EventListSerializer
    pagination_class = Pages

    def get_queryset(self):
        if self.request.query_params.get("period") == "past":
            return m.Event.objects.filter(ends_at__lt=timezone.now()).order_by("-starts_at")
        return upcoming_events()


class EventView(generics.RetrieveAPIView):
    queryset = m.Event.objects.all()
    serializer_class = s.EventSerializer
    lookup_field = "slug"


class FormView(generics.CreateAPIView):
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "forms"
    kind = name_field = ""

    def perform_create(self, serializer):
        obj = serializer.save()
        notify(self.kind, obj, getattr(obj, self.name_field))


class ApplicationView(FormView):
    serializer_class = s.ApplicationSerializer
    kind, name_field = "application", "contact_name"


class MessageView(FormView):
    serializer_class = s.MessageSerializer
    kind, name_field = "message", "name"


class RegistrationView(FormView):
    serializer_class = s.RegistrationSerializer
    kind, name_field = "registration", "name"

    @transaction.atomic
    def perform_create(self, serializer):
        # Блокировка строки события не даёт двум заявкам занять последнее место.
        event = get_object_or_404(m.Event.objects.select_for_update(), slug=self.kwargs["slug"])
        if not event.can_register:
            raise serializers.ValidationError({"non_field_errors": ["registration_closed"]})
        if event.registrations.filter(email__iexact=serializer.validated_data["email"]).exists():
            raise serializers.ValidationError({"email": ["already_registered"]})
        obj = serializer.save(event=event)
        notify(self.kind, obj, obj.name)


class SearchView(APIView):
    @extend_schema(parameters=[OpenApiParameter("q", required=True)], responses=dict)
    def get(self, request):
        q = query(request, "q")[:100]
        if len(q) < 2:
            return Response({"news": [], "members": [], "events": [], "pages": []})
        text = Q(title__icontains=q) | Q(summary__icontains=q) | Q(body__icontains=q)
        pages = m.Page.objects.filter(Q(title__icontains=q) | Q(lead__icontains=q) | Q(body__icontains=q), published=True)
        directions = m.Direction.objects.filter(text)
        return Response({
            "news": [{"slug": n.slug, "title": n.title, "text": n.summary} for n in published_news().filter(text)[:10]],
            "events": [{"slug": e.slug, "title": e.title, "text": e.summary} for e in m.Event.objects.filter(text)[:10]],
            "members": [
                {"slug": x.slug, "title": x.name, "text": x.description}
                for x in published_members().filter(Q(name__icontains=q) | Q(description__icontains=q))[:10]
            ],
            "pages": [{"slug": p.slug, "title": p.title, "text": p.lead} for p in pages[:10]]
            + [{"slug": f"directions/{d.slug}", "title": d.title, "text": d.summary} for d in directions[:10]],
        })
