import { NextResponse, type NextRequest } from "next/server";
import { isLang } from "@/lib/i18n";

/** Адрес без языка ведём на язык из cookie, затем из настроек браузера, затем на русский. */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (isLang(pathname.split("/")[1])) return NextResponse.next();
  const accepted = (req.headers.get("accept-language") ?? "").split(",").map((l) => l.trim().slice(0, 2).toLowerCase());
  const lang = [req.cookies.get("lang")?.value, ...accepted].find((l) => isLang(l)) ?? "ru";
  const url = req.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/((?!_next|api|media|admin|static|.*\\..*).*)"] };
