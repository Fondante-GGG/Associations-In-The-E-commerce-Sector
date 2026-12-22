import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDict, HTML_LANG, isLang, LANGS, type Lang } from "./i18n";

export type LangParams = { params: Promise<{ lang: string }> };
export type SlugParams = { params: Promise<{ lang: string; slug: string }> };
export type Query = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function locale(params: Promise<{ lang: string }>) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return { lang, t: getDict(lang) };
}

export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** title, description, canonical, hreflang и Open Graph для страницы. */
export function meta(lang: Lang, path: string, title: string, description?: string, image?: string | null): Metadata {
  const images = [image || "/og.png"];
  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}${path}`,
      languages: { ...Object.fromEntries(LANGS.map((l) => [HTML_LANG[l], `/${l}${path}`])), "x-default": `/ru${path}` },
    },
    openGraph: { title, description, url: `/${lang}${path}`, images, type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

const LOCALE: Record<Lang, string> = { ru: "ru-RU", ky: "ky-KG", en: "en-GB", zh: "zh-CN" };
const fmt = (lang: Lang, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: "Asia/Bishkek", ...o });

export const date = (lang: Lang, v: string) => fmt(lang, { day: "numeric", month: "long", year: "numeric" }).format(new Date(v));
export const dayMonth = (lang: Lang, v: string) => {
  const parts = fmt(lang, { day: "numeric", month: "long" }).formatToParts(new Date(v));
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return { day: get("day"), month: lang === "zh" ? `${get("month")}月` : get("month") };
};
export const time = (v: string) => fmt("en", { hour: "2-digit", minute: "2-digit" }).format(new Date(v));
/** 10:00–18:00 или две полные даты, если событие идёт несколько дней */
export const range = (lang: Lang, a: string, b: string) =>
  date(lang, a) === date(lang, b) ? `${date(lang, a)}, ${time(a)}–${time(b)}` : `${date(lang, a)}, ${time(a)} – ${date(lang, b)}, ${time(b)}`;
