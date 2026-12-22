import type { MetadataRoute } from "next";
import { api, type Paged } from "@/lib/api";
import { HTML_LANG, LANGS } from "@/lib/i18n";

export const dynamic = "force-dynamic";
type Item = { slug: string; published_at?: string };

/** Все страницы списка: API отдаёт не больше 100 записей за раз. */
async function all(path: string, params: Record<string, string> = {}) {
  const items: Item[] = [];
  for (let page = 1; ; page++) {
    const res = await api<Paged<Item>>(path, "ru", { ...params, page: String(page), page_size: "100" });
    items.push(...(res?.results ?? []));
    if (!res || items.length >= res.count) return items;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.SITE_URL ?? "http://localhost:3010";
  const [directions, members, news, upcoming, past] = await Promise.all([
    api<Item[]>("directions", "ru"), all("members"), all("news"), all("events"), all("events", { period: "past" }),
  ]);
  const paths: [string, string?][] = [
    ...["", "/about", "/directions", "/members", "/news", "/events", "/join", "/contacts", "/privacy"].map((p): [string] => [p]),
    ...(directions ?? []).map((x): [string] => [`/directions/${x.slug}`]),
    ...members.map((x): [string] => [`/members/${x.slug}`]),
    ...news.map((x): [string, string?] => [`/news/${x.slug}`, x.published_at]),
    ...[...upcoming, ...past].map((x): [string] => [`/events/${x.slug}`]),
  ];
  return paths.flatMap(([path, lastModified]) =>
    LANGS.map((l) => ({
      url: `${site}/${l}${path}`, lastModified,
      alternates: { languages: Object.fromEntries(LANGS.map((x) => [HTML_LANG[x], `${site}/${x}${path}`])) },
    })),
  );
}
