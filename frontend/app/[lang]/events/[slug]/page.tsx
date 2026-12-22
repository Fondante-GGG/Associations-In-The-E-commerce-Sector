import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Form } from "@/components/form";
import { CoverImage, Html, PageHead } from "@/components/ui";
import { api, type Event } from "@/lib/api";
import { locale, meta, range, type SlugParams } from "@/lib/page";

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { lang } = await locale(params);
  const { slug } = await params;
  const e = await api<Event>(`events/${slug}`, lang, {}, 0);
  return e ? meta(lang, `/events/${slug}`, e.title, e.summary, e.cover) : {};
}

export default async function EventPage({ params }: SlugParams) {
  const { lang, t } = await locale(params);
  const { slug } = await params;
  const e = await api<Event & { body: string }>(`events/${slug}`, lang, {}, 0);
  if (!e) notFound();
  const p = t.eventsPage;
  const finished = new Date(e.ends_at) < new Date();
  const facts = [[p.when, range(lang, e.starts_at, e.ends_at)], [p.where, e.place], ...(e.seats_left !== null && !finished ? [[p.seats, String(e.seats_left)]] : [])];
  return (
    <>
      <PageHead lang={lang} t={t} title={e.title} lead={e.summary} parent={["/events", t.nav.events]} />
      <div className="wrap band grid items-start gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <div className="min-w-0">
          <CoverImage src={e.cover} kind="event" sizes="(min-width: 1024px) 60vw, 100vw" priority />
          <Html html={e.body} className="mt-10" />
        </div>
        <aside className="order-first rounded-card border border-line lg:sticky lg:top-28 lg:order-none">
          <dl className="grid gap-5 p-7">{facts.map(([k, v]) => <div key={k}><dt className="text-[15px] text-muted">{k}</dt><dd className="text-[19px] font-medium leading-snug">{v}</dd></div>)}</dl>
          <div className="border-t-2 border-dashed border-line p-7">
            {e.can_register ? <a href="#register" className="btn w-full">{p.register}</a> : <p className="font-medium">{finished ? p.finished : e.seats_left === 0 ? p.full : p.closed}</p>}
          </div>
        </aside>
      </div>
      {e.can_register && (
        <section id="register" className="band bg-mist"><div className="wrap"><div className="mx-auto max-w-[860px] rounded-photo border border-line bg-white p-6 md:p-12">
          <h2 className="mb-8">{p.registerTitle}</h2>
          <Form kind="registrations" endpoint={`events/${slug}/registrations`} lang={lang} t={t} fields={[{ name: "name", required: true }, { name: "company" }, { name: "email", required: true }, { name: "phone", required: true }]} />
        </div></div></section>
      )}
    </>
  );
}
