from modeltranslation.translator import TranslationOptions, register

from . import models as m


def translate(model, *fields, required=()):
    opts = type(f"{model.__name__}Options", (TranslationOptions,), {"fields": fields, "required_languages": {"ru": required}})
    register(model)(opts)


translate(m.Page, "title", "lead", "body", "seo_title", "seo_description", required=("title",))
translate(m.Direction, "title", "summary", "body", required=("title", "summary"))
translate(m.MemberCategory, "name", required=("name",))
translate(m.Member, "description")
translate(m.NewsCategory, "name", required=("name",))
translate(m.News, "title", "summary", "body", "seo_title", "seo_description", required=("title", "summary"))
translate(m.Event, "title", "summary", "body", "place", required=("title", "place"))
translate(m.Document, "title", required=("title",))
translate(m.Leader, "name", "position", required=("name", "position"))
translate(m.SiteSettings, "org_name", "address", "work_hours", required=("org_name",))
translate(m.Stat, "label", required=("label",))
