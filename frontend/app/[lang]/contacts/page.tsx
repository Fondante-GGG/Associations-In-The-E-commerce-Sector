import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import { Form } from "@/components/form";
import { PageHead } from "@/components/ui";
import { api, type Settings } from "@/lib/api";
import { locale, meta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  return meta(lang, "/contacts", t.nav.contacts, t.contactsPage.lead);
}

export default async function Contacts({ params }: LangParams) {
  const { lang, t } = await locale(params);
  const s = (await api<Settings>("settings", lang))!;
  const p = t.contactsPage;
  const { latitude: lat, longitude: lng } = s;
  const socials = [["Telegram", s.telegram], ["Instagram", s.instagram], ["Facebook", s.facebook], ["LinkedIn", s.linkedin]].filter(([, u]) => u);
  const big = "text-[21px] font-medium leading-snug wrap-break-word";
  return (
    <>
      <PageHead lang={lang} t={t} title={t.nav.contacts} lead={p.lead} />
      <section className="wrap band grid gap-14 lg:grid-cols-[5fr_7fr] lg:gap-20">
        <dl className="grid content-start gap-7">
          {s.phone && <div><dt className="text-[15px] text-muted">{p.phone}</dt><dd className={big}><a className="text-brand hover:text-navy" href={`tel:${s.phone.replace(/[^+\d]/g, "")}`}>{s.phone}</a></dd></div>}
          {s.email && <div><dt className="text-[15px] text-muted">Email</dt><dd className={big}><a className="text-brand hover:text-navy" href={`mailto:${s.email}`}>{s.email}</a></dd></div>}
          {s.address && <div><dt className="text-[15px] text-muted">{p.address}</dt><dd className={big}>{s.address}</dd></div>}
          {s.work_hours && <div><dt className="text-[15px] text-muted">{p.hours}</dt><dd className={big}>{s.work_hours}</dd></div>}
          {socials.length > 0 && <div className="flex flex-wrap gap-2">{socials.map(([n, u]) => <a key={n} className="chip" href={u} target="_blank" rel="noopener">{n}</a>)}</div>}
        </dl>
        <div><h2 className="mb-7">{p.formTitle}</h2>
          <Form kind="messages" endpoint="messages" lang={lang} t={t} fields={[{ name: "name", required: true }, { name: "email", required: true }, { name: "phone" }, { name: "text", required: true }]} />
        </div>
      </section>
      {lat !== null && lng !== null && (
        <section className="relative">
          <iframe title={p.map} loading="lazy" className="block h-[420px] w-full border-0 bg-sky" src={`https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.012},${lat - 0.005},${lng + 0.012},${lat + 0.005}&layer=mapnik&marker=${lat},${lng}`} />
          <a className="btn btn-white absolute right-4 top-4 border border-line" href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`} target="_blank" rel="noopener">{p.openMap}<ArrowUpRight size={18} aria-hidden="true" /></a>
        </section>
      )}
    </>
  );
}
