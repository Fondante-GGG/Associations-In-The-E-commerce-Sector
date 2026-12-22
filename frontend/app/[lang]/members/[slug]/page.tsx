import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MemberLogo, PageHead } from "@/components/ui";
import { api, type Member } from "@/lib/api";
import { date, locale, meta, type SlugParams } from "@/lib/page";

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { lang } = await locale(params);
  const { slug } = await params;
  const m = await api<Member>(`members/${slug}`, lang);
  return m ? meta(lang, `/members/${slug}`, m.name, m.description.slice(0, 200), m.logo) : {};
}

export default async function MemberPage({ params }: SlugParams) {
  const { lang, t } = await locale(params);
  const { slug } = await params;
  const m = await api<Member>(`members/${slug}`, lang);
  if (!m) notFound();
  const p = t.membersPage;
  return (
    <>
      <PageHead lang={lang} t={t} title={m.name} parent={["/members", t.nav.members]} />
      <div className="wrap band grid items-start gap-10 md:grid-cols-[260px_1fr] md:gap-16">
        <div className="flex aspect-square w-52 items-center justify-center rounded-photo border border-line p-8 md:w-full"><MemberLogo m={m} className="size-full text-[64px]" /></div>
        <div>
          <p className="max-w-[60ch] whitespace-pre-line text-[20px]">{m.description}</p>
          <dl className="mt-8 grid max-w-xl gap-x-10 gap-y-5 sm:grid-cols-2">
            <div><dt className="text-[15px] text-muted">{p.category}</dt><dd className="font-medium"><Link className="text-brand hover:text-navy" href={`/${lang}/members?category=${m.category.slug}`}>{m.category.name}</Link></dd></div>
            <div><dt className="text-[15px] text-muted">{p.since}</dt><dd className="font-medium">{date(lang, m.joined_at)}</dd></div>
          </dl>
          <div className="mt-10 flex flex-wrap gap-3">
            {m.website && <a href={m.website} target="_blank" rel="noopener" className="btn">{p.website}<ArrowUpRight size={18} aria-hidden="true" /></a>}
            <Link href={`/${lang}/members`} className="btn btn-line">{p.back}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
