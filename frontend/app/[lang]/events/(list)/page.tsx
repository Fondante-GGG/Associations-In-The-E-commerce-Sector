import type { Metadata } from "next";
import Link from "next/link";
import { Empty, EventTicket, PageHead, Pagination } from "@/components/ui";
import { api, type Event, type Paged } from "@/lib/api";
import { locale, meta, one, type LangParams, type Query } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  return meta(lang, "/events", t.nav.events, t.eventsPage.lead);
}

export default async function Events({ params, searchParams }: LangParams & Query) {
  const { lang, t } = await locale(params);
  const q = await searchParams;
  const past = one(q.period) === "past", page = Math.max(1, parseInt(one(q.page)) || 1);
  const list = await api<Paged<Event>>("events", lang, { period: past ? "past" : "upcoming", page: String(page) });
  const p = t.eventsPage;
  return (
    <>
      <PageHead lang={lang} t={t} title={t.nav.events} lead={p.lead} />
      <section className="wrap py-12 md:py-16">
        <nav aria-label={t.nav.events} className="mb-10 flex flex-wrap gap-2">
          <Link className="chip" scroll={false} href={`/${lang}/events`} aria-current={!past || undefined}>{p.upcoming}</Link>
          <Link className="chip" scroll={false} href={`/${lang}/events?period=past`} aria-current={past || undefined}>{p.past}</Link>
        </nav>
        {list?.results.length ? (
          <div className="grid gap-5 lg:grid-cols-2">{list.results.map((e) => <EventTicket key={e.slug} e={e} lang={lang} t={t} past={past} />)}</div>
        ) : <Empty title={past ? p.emptyPast : p.emptyUpcoming} hint={past ? undefined : p.emptyHint} />}
        <Pagination count={list?.count ?? 0} page={page} t={t} href={(n) => `/${lang}/events?${past ? "period=past&" : ""}page=${n}`} />
      </section>
    </>
  );
}
