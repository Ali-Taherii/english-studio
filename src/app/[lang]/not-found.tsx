import Link from "next/link";
import { buttonStyle } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";

export default async function NotFound() {
  const t = await getDictionary();
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col items-start gap-4 px-6 py-16">
      <h1 className="text-2xl font-bold">{t.ui.notFoundTitle}</h1>
      <p className="text-ink-muted">{t.ui.notFoundText}</p>
      <Link href={`/${await getLocale()}`} className={buttonStyle.primary}>
        {t.ui.home}
      </Link>
    </section>
  );
}
