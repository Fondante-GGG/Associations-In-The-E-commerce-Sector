import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Html, ICONS, PageHead } from "@/components/ui";
import { api, type Direction } from "@/lib/api";
import { locale, meta, type SlugParams } from "@/lib/page";

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { lang } = await locale(params);
  const { slug } = await params;
  const d = await api<Direction>(`directions/${slug}`, lang);
  return d ? meta(lang, `/directions/${slug}`, d.title, d.summary) : {};
}

export default async function DirectionPage({ params }: SlugParams) {
  const { lang, t } = await locale(params);
  const { slug } = await params;
  const [d, all] = await Promise.all([api<Direction>(`directions/${slug}`, lang), api<Direction[]>("directions", lang)]);
  if (!d) notFound();
  return (
    <>
      <PageHead lang={lang} t={t} title={d.title} lead={d.summary} parent={["/directions", t.nav.directions]} />
      <div className="wrap band grid gap-14 lg:grid-cols-[1fr_360px] lg:gap-20">
        <div>
          <Html html={d.body ?? ""} />
          <div className="mt-12 rounded-card bg-brand p-7 text-white md:p-9">
            <h2 className="text-[24px]">{t.directionsPage.cta}</h2>
            <Link href={`/${lang}/join`} className="btn btn-white mt-6">{t.join}</Link>
          </div>
        </div>
        <aside>
          <h2 className="mb-4 text-[22px]">{t.directionsPage.other}</h2>
          <ul className="border-t border-line">
            {all?.filter((x) => x.slug !== slug).map((x) => {
              const Icon = ICONS[x.icon] ?? ICONS.globe;
              return (
                <li key={x.slug}>
                  <Link href={`/${lang}/directions/${x.slug}`} className="flex min-h-16 items-center gap-4 border-b border-line font-medium hover:text-brand">
                    <Icon size={24} strokeWidth={1.7} className="text-brand" aria-hidden="true" /><span className="flex-1">{x.title}</span><ArrowRight size={18} aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
    </>
  );
}
