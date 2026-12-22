import { Check } from "lucide-react";
import type { Metadata } from "next";
import { Form } from "@/components/form";
import { PageHead } from "@/components/ui";
import { api, type Category } from "@/lib/api";
import { locale, meta, type LangParams } from "@/lib/page";

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const { lang, t } = await locale(params);
  return meta(lang, "/join", t.joinPage.title, t.joinPage.lead);
}

export default async function Join({ params }: LangParams) {
  const { lang, t } = await locale(params);
  const cats = (await api<Category[]>("member-categories", lang)) ?? [];
  const p = t.joinPage;
  return (
    <>
      <PageHead lang={lang} t={t} title={p.title} lead={p.lead}><a href="#form" className="btn mt-8">{t.homePage.ctaButton}</a></PageHead>
      <section className="wrap band grid gap-10 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <h2>{p.benefitsTitle}</h2>
        <dl className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
          {p.benefits.map(([a, b]) => <div key={a} className="border-t-2 border-brand pt-4"><dt className="text-[20px] font-bold leading-snug">{a}</dt><dd className="mt-2 text-muted">{b}</dd></div>)}
        </dl>
      </section>
      <section className="band bg-navy text-white">
        <div className="wrap grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2>{p.stepsTitle}</h2>
            <ol className="mt-8">
              {p.steps.map(([a, b], i) => (
                <li key={a} className="relative flex gap-5 pb-8 last:pb-0 not-last:before:absolute not-last:before:left-[21px] not-last:before:top-11 not-last:before:h-[calc(100%-44px)] not-last:before:border-l-2 not-last:before:border-dashed not-last:before:border-kraft">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-kraft font-bold text-ink">{i + 1}</span>
                  <div className="pt-2"><h3>{a}</h3><p className="mt-1 text-[#d5e0f5]">{b}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h2>{p.termsTitle}</h2>
            <ul className="mt-8 grid gap-5">{p.terms.map((x) => <li key={x} className="flex gap-4"><Check size={24} className="mt-0.5 shrink-0 text-kraft" aria-hidden="true" />{x}</li>)}</ul>
          </div>
        </div>
      </section>
      <section id="form" className="band bg-mist"><div className="wrap"><div className="mx-auto max-w-[860px] rounded-photo border border-line bg-white p-6 md:p-12">
        <h2 className="mb-8">{p.formTitle}</h2>
        <Form kind="applications" endpoint="applications" lang={lang} t={t} fields={[
          { name: "company", required: true }, { name: "tax_id", required: true }, { name: "contact_name", required: true }, { name: "category", options: cats },
          { name: "email", required: true }, { name: "phone", required: true }, { name: "website" }, { name: "message" },
        ]} />
      </div></div></section>
    </>
  );
}
