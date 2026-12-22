"use client";
import { useParams, useRouter } from "next/navigation";
import { startTransition } from "react";
import { getDict } from "@/lib/i18n";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = getDict(useParams<{ lang: string }>().lang).error;
  const router = useRouter();
  return (
    <section className="wrap flex min-h-[60vh] flex-col items-start justify-center py-16">
      <h1>{t.title}</h1><p className="mt-5 max-w-[46ch] text-[19px] text-muted">{t.text}</p>
      <button type="button" className="btn mt-8" onClick={() => startTransition(() => { router.refresh(); reset(); })}>{t.retry}</button>
    </section>
  );
}
