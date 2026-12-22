from django.urls import path

from . import views as v

urlpatterns = [
    path("home", v.HomeView.as_view()),
    path("settings", v.SettingsView.as_view()),
    path("documents", v.DocumentsView.as_view()),
    path("leaders", v.LeadersView.as_view()),
    path("pages/<slug:slug>", v.PageView.as_view()),
    path("directions", v.DirectionsView.as_view()),
    path("directions/<slug:slug>", v.DirectionView.as_view()),
    path("member-categories", v.MemberCategoriesView.as_view()),
    path("members", v.MembersView.as_view()),
    path("members/<slug:slug>", v.MemberView.as_view()),
    path("news-categories", v.NewsCategoriesView.as_view()),
    path("news", v.NewsListView.as_view()),
    path("news/<slug:slug>", v.NewsView.as_view()),
    path("events", v.EventsView.as_view()),
    path("events/<slug:slug>", v.EventView.as_view()),
    path("events/<slug:slug>/registrations", v.RegistrationView.as_view()),
    path("applications", v.ApplicationView.as_view()),
    path("messages", v.MessageView.as_view()),
    path("search", v.SearchView.as_view()),
]
