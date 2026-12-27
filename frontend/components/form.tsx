"use client";
import { CircleCheck, LoaderCircle } from "lucide-react";
import Link from "next/link";
import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Dict, Lang } from "@/lib/i18n";

type Name = "company" | "tax_id" | "contact_name" | "name" | "email" | "phone" | "website" | "category" | "message" | "text";
export type Field = { name: Name; required?: boolean; options?: { slug: string; name: string }[] };
type Kind = "applications" | "messages" | "registrations";
type Errors = Record<string, string>;

const TYPE: Partial<Record<Name, string>> = { email: "email", phone: "tel" };
const AUTOCOMPLETE: Partial<Record<Name, string>> = { company: "organization", contact_name: "name", name: "name", email: "email", phone: "tel", website: "url" };
/** Наш текст вместо стандартного ответа сервера: у Django нет хороших кыргызских переводов. */
const FALLBACK: Partial<Record<Name, string>> = { email: "email", phone: "phone", tax_id: "tax_id", website: "url" };
const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_KEY;
/** Кыргызского у Turnstile нет, показываем русский. */
const CAPTCHA_LANG: Record<Lang, string> = { ru: "ru", ky: "ru", en: "en", zh: "zh-cn" };
type Turnstile = { render(el: HTMLElement, o: { sitekey: string; language: string }): string; reset(id?: string): void; remove(id: string): void };
const turnstile = () => (window as { turnstile?: Turnstile }).turnstile;
const site = (v: string) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v);

/** Рисуем сами: автоматически скрипт делает это только один раз, и на следующей странице капчи бы не было. */
function Captcha({ lang }: { lang: Lang }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<string>(undefined);
  useEffect(() => () => { if (id.current) turnstile()?.remove(id.current); id.current = undefined; }, []);
  const show = () => { if (box.current && !id.current) id.current = turnstile()?.render(box.current, { sitekey: SITE_KEY!, language: CAPTCHA_LANG[lang] }); };
  return (<div className="sm:col-span-2"><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={show} /><div ref={box} /></div>);
}

export function Form({ kind, endpoint, fields, lang, t }: { kind: Kind; endpoint: string; fields: Field[]; lang: Lang; t: Dict }) {
  const f = t.form;
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [errors, setErrors] = useState<Errors>({});
  const busy = useRef(false);
  const form = useRef<HTMLFormElement>(null);

  const text = (code: string) => (code in f.errors ? f.errors[code as keyof typeof f.errors] : code);

  function check(data: Record<string, string>) {
    const e: Errors = {};
    for (const { name, required } of fields) {
      const v = data[name];
      if (!v) { if (required) e[name] = "required"; continue; }
      if (name === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) e[name] = "email";
      if (name === "phone" && !/^\+?[\d\s()-]{7,25}$/.test(v)) e[name] = "phone";
      if (name === "tax_id" && !/^\d{14}$/.test(v)) e[name] = "tax_id";
      if (name === "website" && !/^https?:\/\/[^\s/]+\.[^\s/]{2,}/i.test(site(v))) e[name] = "url";
    }
    if (!data.consent) e.consent = "consent_required";
    return e;
  }

  function fail(e: Errors) {
    setErrors(e);
    setState("idle");
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
  }

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (busy.current) return;
    const data = Object.fromEntries([...new FormData(ev.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
    const bad = check(data);
    if (Object.keys(bad).length) return fail({ ...bad, form: "check" });
    busy.current = true;
    setErrors({});
    setState("sending");
    const { "cf-turnstile-response": captcha, category, ...rest } = data;
    const body = { ...rest, consent: true, ...(category && { category }), ...(captcha && { captcha }), ...(rest.website && { website: site(rest.website) }) };
    try {
      const res = await fetch(`/api/v1/${endpoint}?lang=${lang}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (res.ok) return setState("done");
      if (res.status === 429) return fail({ form: "throttled" });
      if (res.status !== 400) return fail({ form: "network" });
      const e: Errors = {};
      for (const [k, v] of Object.entries((await res.json()) as Record<string, string[]>)) {
        const known = k === "consent" || fields.some((x) => x.name === k);
        const code = String([v].flat()[0]);
        e[known ? k : "form"] = code in f.errors ? code : (FALLBACK[k as Name] ?? code);
      }
      fail({ form: "check", ...e });
    } catch {
      fail({ form: "network" });
    } finally {
      busy.current = false;
      if (SITE_KEY) turnstile()?.reset();
    }
  }

  if (state === "done")
    return (
      <div role="status" className="rounded-card bg-mist p-8 md:p-10">
        <CircleCheck size={44} className="text-brand" aria-hidden="true" />
        <h3 className="mt-4 text-[24px]">{f.okTitle}</h3>
        <p className="mt-2 max-w-[48ch] text-muted">{f.ok[kind]}</p>
        <button type="button" className="btn btn-line mt-6" onClick={() => setState("idle")}>{f.again}</button>
      </div>
    );

  const input = "min-h-12 w-full rounded-field border border-[#7a959f] bg-white px-4 py-2.5 text-base hover:border-brand focus:border-brand aria-invalid:border-danger aria-invalid:bg-[#fdf1f2]";
  return (
    <form ref={form} onSubmit={submit} noValidate className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
      {fields.map(({ name, required, options }) => {
        const id = `f-${name}`;
        const err = errors[name];
        const hint = name === "tax_id" ? f.taxHint : "";
        const area = name === "message" || name === "text";
        const props = { id, name, required, className: input, "aria-invalid": !!err, "aria-describedby": err ? `${id}-e` : hint ? `${id}-h` : undefined };
        return (
          <div key={name} className={area ? "sm:col-span-2" : ""}>
            <label htmlFor={id} className="mb-1.5 block text-[15px] font-medium">
              {f[name]}{!required && <span className="font-normal text-muted">, {f.optional}</span>}
            </label>
            {options ? (
              <select {...props}><option value="">{f.choose}</option>{options.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select>
            ) : area ? (
              <textarea {...props} rows={5} maxLength={3000} />
            ) : (
              <input {...props} type={TYPE[name] ?? "text"} inputMode={name === "tax_id" ? "numeric" : name === "website" ? "url" : undefined} autoComplete={AUTOCOMPLETE[name] ?? "off"} maxLength={name === "tax_id" ? 14 : 150} />
            )}
            {err ? <p id={`${id}-e`} className="mt-1.5 text-[15px] text-danger">{text(err)}</p> : hint && <p id={`${id}-h`} className="mt-1.5 text-[15px] text-muted">{hint}</p>}
          </div>
        );
      })}
      {/* Ловушка для ботов: человек это поле не видит */}
      <input type="text" name="fax" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px]" />
      <div className="sm:col-span-2">
        <label className="flex min-h-11 items-start gap-3 text-base">
          <input type="checkbox" name="consent" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? "f-consent-e" : undefined} className="mt-0.5 size-6 shrink-0 accent-brand" />
          <span>{f.consent} <Link href={`/${lang}/privacy`} target="_blank" className="text-brand underline underline-offset-3">{f.policy}</Link></span>
        </label>
        {errors.consent && <p id="f-consent-e" className="text-[15px] text-danger">{text(errors.consent)}</p>}
      </div>
      {SITE_KEY && <Captcha lang={lang} />}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 sm:col-span-2">
        <button className="btn min-w-44" disabled={state === "sending"}>
          {state === "sending" ? <><LoaderCircle size={20} className="animate-spin" aria-hidden="true" />{f.sending}</> : f.send}
        </button>
        <p role="alert" className="text-base text-danger">{errors.form && text(errors.form)}</p>
      </div>
    </form>
  );
}
