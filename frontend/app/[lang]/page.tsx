import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { HeroScene, Sun } from "@/components/art";
import { CoverImage, EventTicket, ICONS, MemberCard, SectionHead } from "@/components/ui";
import { api, type Home, type News } from "@/lib/api";
import type { Lang } from "@/lib/i18n";
import { date, locale, meta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  return { ...meta(lang, "", t.org, t.hero.text), title: { absolute: t.org } };
}

export default async function HomePage({ params }: LangParams) {
  const { lang, t } = await locale(params);
  const data = (await api<Home>("home", lang))!;
  const h = t.homePage;
  const [lead, ...rest] = data.news;
  return (
    <>
      <section className="relative overflow-hidden bg-lake text-white lg:min-h-[min(52.8vw,calc(100dvh-70px))]">
        <HeroScene className="absolute inset-0 hidden size-full lg:block" />
        <div className="wrap relative pb-8 pt-12 lg:pb-80 lg:pt-20">
          <h1 className="max-w-[15ch]">{t.hero.title}</h1>
          <p className="mt-6 max-w-[40ch] text-[19px] leading-normal">{t.hero.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${lang}/join`} className="btn">{t.join}</Link>
            <Link href={`/${lang}/directions`} className="btn btn-ghost">{t.hero.more}</Link>
          </div>
        </div>
        <HeroScene className="block h-72 w-full sm:h-96 lg:hidden" />
      </section>

      {data.stats.length > 0 && (
        <section className="bg-brand text-white">
          <dl className="wrap grid grid-cols-2 gap-y-8 py-10 md:grid-cols-4 md:py-12">
            {data.stats.map((x) => (
              <div key={x.label} className="flex flex-col-reverse justify-end pr-4">
                <dt className="text-base leading-snug text-[#cfe3ea]">{x.label}</dt>
                <dd className="font-display text-[38px] font-bold leading-tight tracking-tight text-gold md:text-[52px]">{x.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section className="wrap band">
        <div className="mb-8 md:mb-10">
          <h2>{h.directions}</h2>
          <p className="mt-3 text-[19px] text-muted">{h.directionsText}</p>
        </div>
        <ul className="grid border-t border-line lg:grid-cols-2 lg:gap-x-12">
          {data.directions.map((d) => {
            const Icon = ICONS[d.icon] ?? ICONS.globe;
            return (
              <li key={d.slug} className="group relative flex gap-5 border-b border-line py-7 md:gap-7">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full border-[3px] border-brand text-brand transition-colors group-hover:border-red group-hover:text-red"><Icon size={26} strokeWidth={1.8} aria-hidden="true" /></span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[21px] group-hover:text-brand md:text-[23px]"><Link href={`/${lang}/directions/${d.slug}`} className="after:absolute after:inset-0">{d.title}</Link></h3>
                  <p className="mt-1.5 text-muted">{d.summary}</p>
                </div>
                <ArrowRight size={22} aria-hidden="true" className="mt-1.5 hidden shrink-0 text-brand transition-transform group-hover:translate-x-1 sm:block" />
              </li>
            );
          })}
        </ul>
      </section>

      {data.members.length > 0 && (
        <section className="band bg-mist">
          <div className="wrap">
            <SectionHead title={h.members} href={`/${lang}/members`} more={h.allMembers} />
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{data.members.slice(0, 9).map((m) => <MemberCard key={m.slug} m={m} lang={lang} />)}</div>
          </div>
        </section>
      )}

      {lead && (
        <section className="wrap band">
          <SectionHead title={h.news} href={`/${lang}/news`} more={h.allNews} />
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
            <article className="group relative">
              <CoverImage src={lead.cover} kind={lead.category.slug} sizes="(min-width: 1024px) 50vw, 100vw" />
              <NewsMeta n={lead} lang={lang} className="mt-6" />
              <h3 className="mt-2 text-[24px] leading-tight group-hover:text-brand md:text-[28px]"><Link href={`/${lang}/news/${lead.slug}`} className="after:absolute after:inset-0">{lead.title}</Link></h3>
              <p className="mt-3 max-w-[60ch] text-muted">{lead.summary}</p>
            </article>
            <div className="grid content-start gap-10 sm:grid-cols-2 lg:grid-cols-1">
              {rest.map((n) => (
                <article key={n.slug} className="group relative grid gap-5 lg:grid-cols-[240px_1fr]">
                  <CoverImage src={n.cover} kind={n.category.slug} className="self-start" />
                  <div>
                    <NewsMeta n={n} lang={lang} />
                    <h3 className="mt-1.5 text-[19px] group-hover:text-brand"><Link href={`/${lang}/news/${n.slug}`} className="after:absolute after:inset-0">{n.title}</Link></h3>
                    <p className="mt-2 text-base leading-normal text-muted">{n.summary}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {data.events.length > 0 && (
        <section className="wrap pb-[clamp(56px,7vw,96px)]">
          <SectionHead title={h.events} href={`/${lang}/events`} more={h.allEvents} />
          <div className="grid gap-5 lg:grid-cols-2">{data.events.map((e) => <EventTicket key={e.slug} e={e} lang={lang} t={t} />)}</div>
        </section>
      )}

      <section className="relative overflow-hidden bg-red text-white">
        <svg aria-hidden="true" viewBox="0 0 640 400" className="absolute bottom-0 right-0 hidden h-full md:block"><Sun x={400} y={330} r={165} /></svg>
        <div className="wrap relative py-16 md:py-24">
          <h2 className="max-w-[18ch] text-[clamp(30px,3.4vw,44px)] md:max-w-[min(18ch,55%)]">{h.ctaTitle}</h2>
          <p className="mt-4 max-w-[46ch] text-[19px] md:max-w-[min(46ch,48%)]">{h.ctaText}</p>
          <Link href={`/${lang}/join`} className="btn btn-gold mt-8">{h.ctaButton}</Link>
        </div>
      </section>
    </>
  );
}

const NewsMeta = ({ n, lang, className = "" }: { n: News; lang: Lang; className?: string }) => (
  <p className={`flex flex-wrap gap-x-3 text-[15px] text-muted ${className}`}><span className="text-brand">{n.category.name}</span><time dateTime={n.published_at}>{date(lang, n.published_at)}</time></p>
);
