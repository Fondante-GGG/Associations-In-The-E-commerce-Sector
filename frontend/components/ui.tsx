import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ChartNoAxesColumnIncreasing, ChevronLeft, ChevronRight, CreditCard, Globe, GraduationCap, Scale, ShieldCheck, Truck, Users, type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Event, Member, News } from "@/lib/api";
import { PAGE_SIZE } from "@/lib/api";
import type { Dict, Lang } from "@/lib/i18n";
import { date, dayMonth, time } from "@/lib/page";
import { Cover, SealScene } from "./art";
import prose from "@/app/prose.module.scss";

export const ICONS: Record<string, LucideIcon> = {
  scale: Scale, graduation: GraduationCap, globe: Globe, truck: Truck, card: CreditCard, chart: ChartNoAxesColumnIncreasing, shield: ShieldCheck, users: Users,
};

export const Html = ({ html, className = "" }: { html: string; className?: string }) => (
  // HTML очищается на бэкенде при сохранении (nh3)
  <div className={`${prose.prose} ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
);

export function PageHead({ lang, t, title, lead, parent, children }: { lang: Lang; t: Dict; title: string; lead?: string; parent?: [string, string]; children?: ReactNode }) {
  return (
    <div className="relative overflow-hidden bg-mist">
      <SealScene className="absolute -right-24 -top-[104px] hidden w-[620px] lg:block xl:right-0" />
      <div className="wrap relative pb-12 pt-6 md:pb-16">
        <nav aria-label={t.breadcrumb} className="mb-8 flex flex-wrap items-center gap-x-2 text-[15px] text-muted">
          <Link href={`/${lang}`} className="inline-flex min-h-11 items-center hover:text-brand">{t.home}</Link>
          {parent && (<><ChevronRight size={16} aria-hidden="true" /><Link href={`/${lang}${parent[0]}`} className="inline-flex min-h-11 items-center hover:text-brand">{parent[1]}</Link></>)}
        </nav>
        <h1 className="max-w-[20ch] wrap-break-word lg:max-w-[min(20ch,58%)]">{title}</h1>
        {lead && <p className="mt-5 max-w-[60ch] text-[19px] text-muted lg:max-w-[min(60ch,50%)]">{lead}</p>}
        {children}
      </div>
    </div>
  );
}

export const SectionHead = ({ title, href, more }: { title: string; href: string; more: string }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 md:mb-10">
    <h2>{title}</h2>
    <Link href={href} className="link">{more}<ArrowRight size={18} aria-hidden="true" /></Link>
  </div>
);

export function CoverImage({ src, kind, className = "", sizes = "(min-width: 768px) 33vw, 100vw", priority }: { src: string | null; kind: string; className?: string; sizes?: string; priority?: boolean }) {
  return (
    <div className={`relative aspect-[16/10] overflow-hidden rounded-photo bg-sky ${className}`}>
      {src ? <Image src={src} alt="" fill sizes={sizes} preload={priority} className="object-cover" /> : <Cover kind={kind} className="absolute inset-0 size-full" />}
    </div>
  );
}

export const NewsCard = ({ n, lang }: { n: News; lang: Lang }) => (
  <article className="group relative flex flex-col">
    <CoverImage src={n.cover} kind={n.category.slug} />
    <p className="mt-5 flex flex-wrap gap-x-3 text-[15px] text-muted"><span className="text-brand">{n.category.name}</span><time dateTime={n.published_at}>{date(lang, n.published_at)}</time></p>
    <h3 className="mt-2 group-hover:text-brand"><Link href={`/${lang}/news/${n.slug}`} className="after:absolute after:inset-0">{n.title}</Link></h3>
    <p className="mt-2 text-base text-muted">{n.summary}</p>
  </article>
);

/** Карточка события в виде отрывного билета: слева дата, справа содержание. */
export function EventTicket({ e, lang, t, past }: { e: Event; lang: Lang; t: Dict; past?: boolean }) {
  const d = dayMonth(lang, e.starts_at);
  return (
    <article className="group relative flex overflow-hidden rounded-card border border-line bg-white transition-colors hover:border-brand">
      <div className={`flex w-28 shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white px-2 py-6 text-center sm:w-36 ${past ? "bg-sky text-navy" : "bg-brand text-gold"}`}>
        <span className="font-display text-[44px] font-bold leading-none tracking-tight sm:text-[56px]">{d.day}</span>
        <span className="mt-1 text-[15px]">{d.month}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-7">
        <h3 className="group-hover:text-brand"><Link href={`/${lang}/events/${e.slug}`} className="after:absolute after:inset-0">{e.title}</Link></h3>
        <p className="mt-2 text-base text-muted">{e.summary}</p>
        <p className="mt-auto pt-4 text-[15px]">
          {time(e.starts_at)}, {e.place}
          {!past && e.seats_left !== null && <span className="block text-muted">{t.eventsPage.seats}: {e.seats_left}</span>}
        </p>
      </div>
    </article>
  );
}

const TONES = ["bg-brand text-white", "bg-gold text-ink", "bg-lake text-white", "bg-sky text-navy"];
export function MemberLogo({ m, className = "size-14 text-[22px]" }: { m: Member; className?: string }) {
  if (m.logo)
    return <span className={`relative block shrink-0 ${className}`}><Image src={m.logo} alt="" fill sizes="160px" className="object-contain" /></span>;
  const words = m.name.split(/\s+/);
  const tone = TONES[[...m.slug].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-card font-bold ${tone} ${className}`}>{words.slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>;
}

export const MemberCard = ({ m, lang }: { m: Member; lang: Lang }) => (
  <article className="group relative flex min-w-0 items-center gap-4 rounded-card border border-line bg-white p-5 transition-colors hover:border-brand">
    <MemberLogo m={m} />
    <div className="min-w-0">
      <h3 className="wrap-break-word group-hover:text-brand"><Link href={`/${lang}/members/${m.slug}`} className="after:absolute after:inset-0">{m.name}</Link></h3>
      <p className="text-[15px] leading-snug text-muted">{m.category.name}</p>
    </div>
  </article>
);

export const Empty = ({ title, hint, children }: { title: string; hint?: string; children?: ReactNode }) => (
  <div className="rounded-card bg-mist px-6 py-14 text-center">
    <h2 className="text-[22px]">{title}</h2>
    {hint && <p className="mt-2 text-muted">{hint}</p>}
    {children && <div className="mt-6">{children}</div>}
  </div>
);

export function Pagination({ count, page, href, t }: { count: number; page: number; href: (p: number) => string; t: Dict }) {
  const total = Math.ceil(count / PAGE_SIZE);
  if (total < 2) return null;
  const near = Array.from({ length: total }, (_, i) => i + 1).filter((p) => p === 1 || p === total || Math.abs(p - page) < 2);
  return (
    <nav aria-label={t.pagination.label} className="mt-12 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && <Link className="chip" href={href(page - 1)} aria-label={t.pagination.prev}><ChevronLeft size={18} /></Link>}
      {near.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && p - near[i - 1] > 1 && <span className="text-muted">…</span>}
          <Link className="chip" href={href(p)} aria-current={p === page ? "page" : undefined}>{p}</Link>
        </span>
      ))}
      {page < total && <Link className="chip" href={href(page + 1)} aria-label={t.pagination.next}><ChevronRight size={18} /></Link>}
    </nav>
  );
}

export const ListSkeleton = () => (
  <div role="status" aria-busy="true" className="animate-pulse">
    <div className="bg-mist"><div className="wrap pb-20 pt-24"><div className="h-12 w-72 max-w-full rounded-btn bg-sky" /><div className="mt-6 h-6 w-96 max-w-full rounded-btn bg-sky" /></div></div>
    <div className="wrap band grid gap-8 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="aspect-[4/3] rounded-photo bg-mist" />)}</div>
  </div>
);
