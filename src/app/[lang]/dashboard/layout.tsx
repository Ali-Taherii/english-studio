import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { LogoutButton } from "@/components/LogoutButton";
import { SideNav } from "@/components/SideNav";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatDate, formatNumber } from "@/lib/format";
import { myPackages } from "@/lib/student";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.dashboard.metaTitle, robots: { index: false } };
}

// Frame around every student page. Like the panel's, it checks nobody on behalf of the pages.
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getDictionary();
  const nav = t.dashboard.nav;
  const base = `/${locale}/dashboard`;

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Suspense fallback={<div className="bg-surface-0 md:w-60" />}>
        <SideNav
          label={t.dashboard.metaTitle}
          items={[
            { href: base, label: nav.home },
            { href: `${base}/homework`, label: nav.homework },
            { href: `${base}/lessons`, label: nav.lessons },
            { href: `${base}/package`, label: nav.package },
            { href: `${base}/progress`, label: nav.progress },
            { href: `${base}/settings`, label: nav.settings },
          ]}
        >
          <Suspense fallback={null}>
            <PackageCard locale={locale} t={t.dashboard} />
          </Suspense>
          <LogoutButton locale={locale} label={t.auth.logout} />
        </SideNav>
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col gap-6 px-5 py-8 md:px-8">{children}</div>
    </div>
  );
}

// Remaining lessons of the package in use, always in sight.
async function PackageCard({ locale, t }: { locale: Locale; t: Dictionary["dashboard"] }) {
  const user = await requireUser(locale, "student");
  const current = (await myPackages(await userClient())).find((item) => item.status === "active");
  if (!current) return null;
  const left = current.lessons_total - current.lessons_used;

  return (
    <div className="hidden w-full flex-col gap-1.5 rounded-md bg-surface-200 p-4 md:flex">
      <span className="text-[13px] font-semibold text-ink-muted">
        <bdi>{current.title[locale]}</bdi>
      </span>
      <strong>
        {fill(t.leftOf, { left: formatNumber(locale, left), total: formatNumber(locale, current.lessons_total) })}
      </strong>
      <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-surface-0">
        <span className="block h-full bg-brand" style={{ width: `${(current.lessons_used / current.lessons_total) * 100}%` }} />
      </span>
      <span className="text-[13px] text-ink-muted">
        {fill(t.validUntil, { date: formatDate(locale, current.expires_at, { timeZone: user.timezone }) })}
      </span>
    </div>
  );
}
