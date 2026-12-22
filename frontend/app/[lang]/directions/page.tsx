import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ICONS, PageHead } from "@/components/ui";
import { api, type Direction } from "@/lib/api";
import { locale, meta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  return meta(lang, "/directions", t.homePage.directions, t.directionsPage.lead);
}

export default async function Directions({ params }: LangParams) {
  const { lang, t } = await locale(params);
  const items = (await api<Direction[]>("directions", lang)) ?? [];
  return (
    <>
      <PageHead lang={lang} t={t} title={t.homePage.directions} lead={t.directionsPage.lead} />
      <ul className="wrap band grid gap-5 md:grid-cols-2">
        {items.map((d) => {
          const Icon = ICONS[d.icon] ?? ICONS.globe;
          return (
            <li key={d.slug} className="group relative flex flex-col rounded-card border border-line p-7 transition-colors hover:border-brand hover:bg-brand hover:text-white md:p-9">
              <Icon size={44} strokeWidth={1.5} className="text-brand group-hover:text-white" aria-hidden="true" />
              <h2 className="mt-8 text-[24px] md:text-[26px]"><Link href={`/${lang}/directions/${d.slug}`} className="after:absolute after:inset-0">{d.title}</Link></h2>
              <p className="mt-3 text-muted group-hover:text-white">{d.summary}</p>
              <ArrowRight size={24} className="mt-6 text-brand transition-transform group-hover:translate-x-1 group-hover:text-white" aria-hidden="true" />
            </li>
          );
        })}
      </ul>
    </>
  );
}
