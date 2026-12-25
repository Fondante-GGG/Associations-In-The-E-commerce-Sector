"use client";
import { Check, ChevronDown, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { HTML_LANG, LANG_NAMES, LANG_SHORT, LANGS, type Dict, type Lang } from "@/lib/i18n";
import { Logo } from "./art";

import { NAV } from "./nav";

function LangLinks({ lang, onPick, className }: { lang: Lang; onPick: () => void; className: string }) {
  const rest = usePathname().replace(/^\/[^/]+/, "");
  const query = useSearchParams().toString();
  return LANGS.map((l) => (
    <Link
      key={l} href={`/${l}${rest}${query ? `?${query}` : ""}`} lang={HTML_LANG[l]} hrefLang={HTML_LANG[l]} scroll={false}
      aria-current={l === lang ? "true" : undefined} className={className}
      onClick={() => { document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`; onPick(); }}
    >
      {LANG_NAMES[l]}{l === lang && <Check size={16} aria-hidden="true" />}
    </Link>
  ));
}

export function Header({ lang, t, name }: { lang: Lang; t: Dict; name: string }) {
  const path = usePathname();
  const [menu, setMenu] = useState(false);
  const [langs, setLangs] = useState(false);
  const langBox = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => { setMenu(false); setLangs(false); }, [path]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (langs) { setLangs(false); langBox.current?.querySelector("button")?.focus(); }
      if (menu) { setMenu(false); toggle.current?.focus(); }
    };
    const click = (e: PointerEvent) => { if (!langBox.current?.contains(e.target as Node)) setLangs(false); };
    addEventListener("keydown", key); addEventListener("pointerdown", click);
    document.body.style.overflow = menu ? "hidden" : "";
    return () => { removeEventListener("keydown", key); removeEventListener("pointerdown", click); document.body.style.overflow = ""; };
  }, [langs, menu]);

  const current = (p: string) => (path.startsWith(`/${lang}/${p}`) ? "page" : undefined);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap flex min-h-[84px] items-center gap-3 min-[1400px]:gap-6">
        <Link href={`/${lang}`} className="mr-auto flex min-w-0 items-center gap-3 py-2">
          <Logo priority className="size-14 sm:size-16" />
          <strong className="font-display xl:min-w-[12.5rem] max-w-[15.5rem] text-[14px] leading-[1.25] text-balance sm:text-[15px]">{name}</strong>
        </Link>
        <nav aria-label={t.menu} className="hidden items-center gap-4 text-[15px] xl:flex min-[1400px]:gap-7">
          {NAV.map((p) => (
            <Link key={p} href={`/${lang}/${p}`} aria-current={current(p)} className="whitespace-nowrap border-b-[3px] border-transparent py-2.5 hover:text-brand aria-[current]:border-gold aria-[current]:text-brand">{t.nav[p]}</Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1">
          <Link href={`/${lang}/search`} aria-label={t.search} className="hidden size-11 items-center justify-center rounded-btn hover:bg-mist hover:text-brand sm:flex"><Search size={20} /></Link>
          <div ref={langBox} className="relative hidden sm:block">
            <button type="button" aria-expanded={langs} aria-label={`${t.language}: ${LANG_NAMES[lang]}`} onClick={() => setLangs(!langs)} className="flex h-11 items-center gap-1 rounded-btn px-2.5 text-[15px] hover:bg-mist">
              {LANG_SHORT[lang]}<ChevronDown size={16} className={langs ? "rotate-180" : ""} />
            </button>
            {langs && (
              <div className="absolute right-0 top-full mt-2 w-44 rounded-card border border-line bg-white p-1.5 shadow-[0_12px_32px_rgb(11_54_66/.16)]">
                <Suspense><LangLinks lang={lang} onPick={() => setLangs(false)} className="flex min-h-11 items-center justify-between rounded-field px-3 text-[15px] hover:bg-mist aria-[current]:text-brand" /></Suspense>
              </div>
            )}
          </div>
          <Link href={`/${lang}/join`} className="btn ml-2 hidden min-h-11 px-5 py-2 text-[15px] md:inline-flex">{t.joinShort}</Link>
          <button ref={toggle} type="button" aria-expanded={menu} aria-controls="mobile-menu" aria-label={menu ? t.close : t.menu} onClick={() => setMenu(!menu)} className="flex size-11 items-center justify-center rounded-btn hover:bg-mist xl:hidden">
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {menu && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full h-[calc(100dvh-100%)] overflow-y-auto border-t border-line bg-white xl:hidden">
          <div className="wrap flex flex-col py-4">
            {[...NAV, "search" as const].map((p) => (
              <Link key={p} href={`/${lang}/${p}`} aria-current={current(p)} className="flex min-h-14 items-center border-b border-line text-[20px] font-medium aria-[current]:text-brand">{p === "search" ? t.search : t.nav[p]}</Link>
            ))}
            <Link href={`/${lang}/join`} className="btn mt-6">{t.join}</Link>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <Suspense><LangLinks lang={lang} onPick={() => setMenu(false)} className="chip justify-between" /></Suspense>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
