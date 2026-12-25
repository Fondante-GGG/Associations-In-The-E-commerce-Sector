import { Download, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Html, PageHead } from "@/components/ui";
import { api, type Doc, type Leader, type Page } from "@/lib/api";
import { locale, meta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  const p = await api<Page>("pages/about", lang);
  return meta(lang, "/about", p?.seo_title || p?.title || t.nav.about, p?.seo_description || p?.lead);
}

export default async function About({ params }: LangParams) {
  const { lang, t } = await locale(params);
  const [p, leaders, docs] = await Promise.all([api<Page>("pages/about", lang), api<Leader[]>("leaders", lang), api<Doc[]>("documents", lang)]);
  if (!p) notFound();
  return (
    <>
      <PageHead lang={lang} t={t} title={p.title} lead={p.lead} />
      <section className="wrap band"><Html html={p.body} className="text-[20px]" /><Link href={`/${lang}/join`} className="btn mt-10">{t.join}</Link></section>
      {!!leaders?.length && (
        <section className="band bg-mist">
          <div className="wrap">
            <h2 className="mb-10">{t.aboutPage.board}</h2>
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {leaders.map((l) => (
                <li key={l.position + l.name}>
                  <div className="relative flex aspect-[4/3] items-end justify-center overflow-hidden rounded-photo bg-sky">
                    {l.photo ? <Image src={l.photo} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" /> : <UserRound size={150} strokeWidth={0.8} fill="#8fbccd" className="-mb-3 text-[#8fbccd]" aria-hidden="true" />}
                  </div>
                  <h3 className="mt-4">{l.name}</h3><p className="text-muted">{l.position}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <section className="wrap band">
        <h2 className="mb-8">{t.aboutPage.documents}</h2>
        {docs?.length ? (
          <ul className="border-t border-line">
            {docs.map((d) => (
              <li key={d.file}>
                <a href={d.file} download className="group flex min-h-16 items-center gap-4 border-b border-line py-4 hover:text-brand">
                  <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-field bg-sky text-[14px] font-bold uppercase text-navy">{d.file.split(".").pop()}</span>
                  <span className="min-w-0 flex-1 font-medium">{d.title}<span className="block text-[15px] font-normal text-muted">{Math.max(1, Math.round(d.size / 1024))} KB</span></span>
                  <Download size={22} aria-hidden="true" className="shrink-0 text-brand" /><span className="sr-only">{t.aboutPage.download}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : <p className="text-muted">{t.aboutPage.empty}</p>}
      </section>
    </>
  );
}
