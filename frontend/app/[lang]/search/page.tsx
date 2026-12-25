import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHead } from "@/components/ui";
import { api, type SearchResult } from "@/lib/api";
import { locale, one, type LangParams, type Query } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { t } = await locale(params);
  return { title: t.search, robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: LangParams & Query) {
  const { lang, t } = await locale(params);
  const q = one((await searchParams).q).trim().slice(0, 100);
  const p = t.searchPage;
  const found = q.length > 1 ? await api<SearchResult>("search", lang, { q }) : null;
  const groups = ([["news", t.nav.news], ["events", t.nav.events], ["members", t.nav.members], ["pages", p.pages]] as const).filter(([k]) => found?.[k].length);
  return (
    <>
      <PageHead lang={lang} t={t} title={t.search}>
        <form role="search" className="mt-8 max-w-2xl">
          <label htmlFor="q" className="mb-1.5 block text-[15px] font-medium">{p.label}</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input id="q" type="search" name="q" defaultValue={q} key={q} minLength={2} required aria-describedby="q-hint" className="min-h-13 w-full flex-1 rounded-field border border-[#7a959f] bg-white px-4 text-base hover:border-brand" />
            <button className="btn">{t.membersPage.find}</button>
          </div>
          <p id="q-hint" className="mt-1.5 text-[15px] text-muted">{p.hint}</p>
        </form>
      </PageHead>
      {found && (
        <section className="wrap grid gap-14 py-14">
          {groups.map(([k, title]) => (
            <div key={k} className="grid gap-4 md:grid-cols-[220px_1fr]">
              <h2 className="text-[22px]">{title}</h2>
              <ul className="border-t border-line">
                {found[k].map((x) => (
                  <li key={x.slug} className="group relative border-b border-line py-5">
                    <h3 className="group-hover:text-brand"><Link className="after:absolute after:inset-0" href={`/${lang}/${k === "pages" ? "" : `${k}/`}${x.slug}`}>{x.title}</Link></h3>
                    <p className="mt-1 text-base text-muted">{x.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {!groups.length && <Empty title={p.empty} hint={p.emptyHint} />}
        </section>
      )}
    </>
  );
}
