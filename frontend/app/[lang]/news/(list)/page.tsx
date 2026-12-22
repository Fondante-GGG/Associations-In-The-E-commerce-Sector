import type { Metadata } from "next";
import Link from "next/link";
import { Empty, NewsCard, PageHead, Pagination } from "@/components/ui";
import { api, type Category, type News, type Paged } from "@/lib/api";
import { locale, meta, one, type LangParams, type Query } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  return meta(lang, "/news", t.nav.news, t.newsPage.lead);
}

export default async function NewsList({ params, searchParams }: LangParams & Query) {
  const { lang, t } = await locale(params);
  const q = await searchParams;
  const category = one(q.category), page = Math.max(1, parseInt(one(q.page)) || 1);
  const [list, cats] = await Promise.all([
    api<Paged<News>>("news", lang, { category, page: String(page) }),
    api<Category[]>("news-categories", lang),
  ]);
  return (
    <>
      <PageHead lang={lang} t={t} title={t.nav.news} lead={t.newsPage.lead} />
      <section className="wrap py-12 md:py-16">
        <nav aria-label={t.nav.news} className="mb-10 flex flex-wrap gap-2">
          <Link className="chip" scroll={false} href={`/${lang}/news`} aria-current={!category || undefined}>{t.newsPage.all}</Link>
          {cats?.map((c) => <Link key={c.slug} className="chip" scroll={false} href={`/${lang}/news?category=${c.slug}`} aria-current={c.slug === category || undefined}>{c.name}</Link>)}
        </nav>
        {list?.results.length ? (
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">{list.results.map((n) => <NewsCard key={n.slug} n={n} lang={lang} />)}</div>
        ) : <Empty title={t.newsPage.empty}><Link className="btn btn-line" href={`/${lang}/news`}>{t.homePage.allNews}</Link></Empty>}
        <Pagination count={list?.count ?? 0} page={page} t={t} href={(n) => `/${lang}/news?${new URLSearchParams({ ...(category && { category }), page: String(n) })}`} />
      </section>
    </>
  );
}
