import "server-only";
import type { Lang } from "./i18n";

export type Category = { slug: string; name: string };
export type Direction = { slug: string; title: string; summary: string; icon: string; body?: string };
export type Member = { slug: string; name: string; logo: string | null; category: Category; description: string; website: string; joined_at: string };
export type News = { slug: string; title: string; summary: string; cover: string | null; category: Category; published_at: string };
export type NewsFull = News & { body: string; seo_title: string; seo_description: string };
export type Event = {
  slug: string; title: string; summary: string; cover: string | null; starts_at: string; ends_at: string;
  place: string; seats_left: number | null; can_register: boolean;
};
export type Page = { slug: string; title: string; lead: string; body: string; seo_title: string; seo_description: string };
export type Doc = { title: string; file: string; size: number };
export type Leader = { name: string; position: string; photo: string | null };
export type Stat = { value: string; label: string };
export type Settings = {
  org_name: string; address: string; work_hours: string; phone: string; email: string;
  telegram: string; instagram: string; facebook: string; linkedin: string;
  latitude: number | null; longitude: number | null; demo_notice: boolean; stats: Stat[];
};
export type Home = { stats: Stat[]; directions: Direction[]; members: Member[]; news: News[]; events: Event[] };
export type Paged<T> = { count: number; results: T[] };
export type Hit = { slug: string; title: string; text: string };
export type SearchResult = Record<"news" | "events" | "members" | "pages", Hit[]>;

export const PAGE_SIZE = 9;
const BASE = process.env.API_URL ?? "http://127.0.0.1:8010";

/** Возвращает null на 404, на остальных ошибках бросает исключение (его ловит error.tsx). */
export async function api<T>(path: string, lang: Lang, params: Record<string, string | undefined> = {}, revalidate?: number): Promise<T | null> {
  const query = new URLSearchParams({ lang });
  for (const [k, v] of Object.entries(params)) if (v) query.set(k, v);
  // Ответы с параметрами посетителя не кэшируем: иначе случайные запросы забьют диск сервера.
  const seconds = revalidate ?? (query.size > 1 ? 0 : 30);
  const res = await fetch(`${BASE}/api/v1/${path}?${query}`, { next: { revalidate: seconds } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path}: ${res.status}`);
  return res.json();
}
