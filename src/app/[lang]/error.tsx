"use client";

import { useParams } from "next/navigation";
import en from "@/i18n/messages/en.json";
import fa from "@/i18n/messages/fa.json";

// Shown when a page fails to load. An error page can't wait for messages, so it holds both.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = lang === "en" ? en.ui : fa.ui;
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 px-6 py-16">
      <h1 className="text-2xl font-bold">{t.errorTitle}</h1>
      <p className="text-ink-muted">{t.errorText}</p>
      <button type="button" onClick={reset} className="rounded-md bg-accent px-7 py-3 font-bold text-surface-0">
        {t.retry}
      </button>
    </section>
  );
}
