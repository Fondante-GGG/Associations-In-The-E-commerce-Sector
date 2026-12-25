"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Parcel } from "@/components/art";
import { getDict } from "@/lib/i18n";

export default function NotFound() {
  const { lang = "ru" } = useParams<{ lang: string }>();
  const t = getDict(lang);
  return (
    <section className="bg-mist"><div className="wrap grid min-h-[60vh] items-center gap-6 py-16 md:grid-cols-2">
      <div><h1>{t.notFound.title}</h1><p className="mt-5 max-w-[40ch] text-[19px] text-muted">{t.notFound.text}</p><Link href={`/${lang}`} className="btn mt-8">{t.notFound.home}</Link></div>
      <svg aria-hidden="true" viewBox="0 0 420 400" className="h-72 w-full md:h-96"><Parcel x={230} y={360} label={["404", "?"]} shadow="#8fbccd" /></svg>
    </div></section>
  );
}
