import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Html, PageHead } from "@/components/ui";
import { api, type Page } from "@/lib/api";
import { locale, meta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  const p = await api<Page>("pages/privacy", lang);
  return meta(lang, "/privacy", p?.seo_title || p?.title || t.footer.privacy, p?.seo_description);
}

export default async function Privacy({ params }: LangParams) {
  const { lang, t } = await locale(params);
  const p = await api<Page>("pages/privacy", lang);
  if (!p) notFound();
  return (<><PageHead lang={lang} t={t} title={p.title} lead={p.lead} /><section className="wrap band"><Html html={p.body} /></section></>);
}
