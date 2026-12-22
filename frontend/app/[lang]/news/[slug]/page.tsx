import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CoverImage, Html, NewsCard, PageHead } from "@/components/ui";
import { api, type News, type NewsFull, type Paged } from "@/lib/api";
import { date, locale, meta, type SlugParams } from "@/lib/page";

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { lang } = await locale(params);
  const { slug } = await params;
  const n = await api<NewsFull>(`news/${slug}`, lang);
  if (!n) return {};
  const m = meta(lang, `/news/${slug}`, n.seo_title || n.title, n.seo_description || n.summary, n.cover);
  return { ...m, openGraph: { ...m.openGraph, type: "article", publishedTime: n.published_at } };
}

export default async function NewsPage({ params }: SlugParams) {
  const { lang, t } = await locale(params);
  const { slug } = await params;
  const [n, list] = await Promise.all([api<NewsFull>(`news/${slug}`, lang), api<Paged<News>>("news", lang)]);
  if (!n) notFound();
  const more = list?.results.filter((x) => x.slug !== slug).slice(0, 3) ?? [];
  return (
    <>
      <PageHead lang={lang} t={t} title={n.title} parent={["/news", t.nav.news]}>
        <p className="mt-5 flex flex-wrap gap-x-4 text-base text-muted">
          <Link className="text-brand hover:text-navy" href={`/${lang}/news?category=${n.category.slug}`}>{n.category.name}</Link>
          <time dateTime={n.published_at}>{date(lang, n.published_at)}</time>
        </p>
      </PageHead>
      <article className="wrap band">
        <div className="mx-auto max-w-[860px]">
          <CoverImage src={n.cover} kind={n.category.slug} sizes="860px" priority />
          <p className="mt-10 max-w-[56ch] text-[22px] font-medium leading-snug">{n.summary}</p>
          <Html html={n.body} className="mt-7" />
        </div>
      </article>
      {more.length > 0 && (
        <section className="band bg-mist"><div className="wrap">
          <h2 className="mb-10">{t.newsPage.more}</h2>
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{more.map((x) => <NewsCard key={x.slug} n={x} lang={lang} />)}</div>
        </div></section>
      )}
    </>
  );
}
