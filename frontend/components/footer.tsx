import Link from "next/link";
import type { Settings } from "@/lib/api";
import type { Dict, Lang } from "@/lib/i18n";
import { Logo, SealBand } from "./art";
import { NAV } from "./nav";

export function Footer({ lang, t, name, s }: { lang: Lang; t: Dict; name: string; s: Settings | null }) {
  const socials = s ? ([["Telegram", s.telegram], ["Instagram", s.instagram], ["Facebook", s.facebook], ["LinkedIn", s.linkedin]] as const).filter(([, u]) => u) : [];
  const a = "inline-flex min-h-11 items-center text-white hover:text-gold";
  return (
    <footer className="bg-navy text-white">
      <SealBand />
      <div className="wrap grid gap-10 pb-10 pt-12 md:grid-cols-[1.2fr_1.4fr_1fr]">
        <div>
          <Logo sizes="144px" className="size-36" />
          <p className="mt-5 max-w-[24ch] font-display text-[19px] font-bold leading-snug">{name}</p>
        </div>
        <nav aria-label={t.footer.sections}>
          <h2 className="mb-2 text-base font-sans font-normal tracking-normal text-[#a9cbd7]">{t.footer.sections}</h2>
          <ul className="grid grid-cols-2 gap-x-6">
            {NAV.map((p) => <li key={p}><Link className={a} href={`/${lang}/${p}`}>{t.nav[p]}</Link></li>)}
            <li><Link className={a} href={`/${lang}/join`}>{t.joinShort}</Link></li>
          </ul>
        </nav>
        <div>
          <h2 className="mb-2 text-base font-sans font-normal tracking-normal text-[#a9cbd7]">{t.footer.contacts}</h2>
          <address className="flex flex-col items-start not-italic">
            {s?.phone && <a className={a} href={`tel:${s.phone.replace(/[^+\d]/g, "")}`}>{s.phone}</a>}
            {s?.email && <a className={a} href={`mailto:${s.email}`}>{s.email}</a>}
            {s?.address && <span className="py-2">{s.address}</span>}
          </address>
          {socials.length > 0 && <p className="flex flex-wrap gap-x-5">{socials.map(([n, u]) => <a key={n} className={a} href={u} target="_blank" rel="noopener">{n}</a>)}</p>}
        </div>
      </div>
      <div className="border-t border-[#2b5866]">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 py-4 text-[15px] text-[#cfe3ea]">
          <span>© {new Date().getFullYear()}</span>
          <Link className="inline-flex min-h-11 items-center hover:text-white" href={`/${lang}/privacy`}>{t.footer.privacy}</Link>
        </div>
      </div>
    </footer>
  );
}
