import type { Metadata, Viewport } from "next";
import { Inter, Montserrat } from "next/font/google";
import Script from "next/script";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { api, type Settings } from "@/lib/api";
import { getDict, HTML_LANG } from "@/lib/i18n";
import { locale, type LangParams } from "@/lib/page";
import "../globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-inter", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin", "cyrillic", "cyrillic-ext"], variable: "--font-montserrat", display: "swap" });
const GA = process.env.NEXT_PUBLIC_GA_ID;

export const viewport: Viewport = { themeColor: "#114d5d" };

export async function generateMetadata({ params }: LangParams): Promise<Metadata> {
  const t = getDict((await params).lang);
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3010"),
    title: { default: t.org, template: `%s | ${t.org}` },
    description: t.hero.text,
    openGraph: { siteName: t.org, images: ["/og.png"] },
  };
}

export default async function Layout({ params, children }: LangParams & { children: React.ReactNode }) {
  const { lang, t } = await locale(params);
  const settings = await api<Settings>("settings", lang).catch(() => null);
  const name = settings?.org_name || t.org;
  return (
    <html lang={HTML_LANG[lang]} className={`${inter.variable} ${montserrat.variable}`} data-scroll-behavior="smooth">
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="btn fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">{t.skip}</a>
        {settings?.demo_notice && <p className="bg-navy px-4 py-2 text-center text-[14px] leading-snug text-white">{t.demo}</p>}
        <Header lang={lang} t={t} name={name} />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">{children}</main>
        <Footer lang={lang} t={t} name={name} s={settings} />
        {GA && (<>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} />
          <Script id="ga">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}')`}</Script>
        </>)}
      </body>
    </html>
  );
}
