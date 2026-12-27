import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Empty, MemberCard, PageHead, Pagination } from "@/components/ui";
import { api, type Category, type Member, type Paged } from "@/lib/api";
import { locale, meta, one, type LangParams, type Query } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  return meta(lang, "/members", t.homePage.members, t.membersPage.lead);
}

export default async function Members({ params, searchParams }: LangParams & Query) {
  const { lang, t } = await locale(params);
  const q = await searchParams;
  const search = one(q.search), category = one(q.category), page = Math.max(1, parseInt(one(q.page)) || 1);
  const [list, cats] = await Promise.all([
    api<Paged<Member>>("members", lang, { search, category, page: String(page) }),
    api<Category[]>("member-categories", lang),
  ]);
  const p = t.membersPage;
  const href = (o: Record<string, string>) => {
    const s = new URLSearchParams(Object.entries({ search, category, ...o }).filter(([, v]) => v)).toString();
    return `/${lang}/members${s ? `?${s}` : ""}`;
  };
  return (
    <>
      <PageHead lang={lang} t={t} title={t.homePage.members} lead={p.lead}>
        <form action={`/${lang}/members`} role="search" className="mt-8 flex max-w-2xl flex-col gap-2 sm:flex-row">
          {category && <input type="hidden" name="category" value={category} />}
          <label className="relative flex-1">
            <span className="sr-only">{p.searchLabel}</span>
            <Search size={20} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input type="search" name="search" defaultValue={search} key={search} placeholder={p.searchLabel} className="min-h-13 w-full rounded-field border border-[#7a959f] bg-white pl-12 pr-4 text-base placeholder:text-muted hover:border-brand" />
          </label>
          <button className="btn">{p.find}</button>
        </form>
      </PageHead>
      <section className="wrap py-12 md:py-16">
        <nav aria-label={p.category} className="mb-8 flex flex-wrap gap-2">
          <Link className="chip" scroll={false} href={href({ category: "" })} aria-current={!category || undefined}>{p.all}</Link>
          {cats?.map((c) => <Link key={c.slug} className="chip" scroll={false} href={href({ category: c.slug })} aria-current={c.slug === category || undefined}>{c.name}</Link>)}
        </nav>
        {list?.results.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.results.map((m) => <MemberCard key={m.slug} m={m} lang={lang} />)}</div>
        ) : !search && !category ? <Empty title={p.none} hint={p.noneHint} /> : (
          <Empty title={p.empty} hint={p.emptyHint}><Link className="btn btn-line" href={`/${lang}/members`}>{p.reset}</Link></Empty>
        )}
        <Pagination count={list?.count ?? 0} page={page} t={t} href={(n) => href({ page: String(n) })} />
      </section>
    </>
  );
}
