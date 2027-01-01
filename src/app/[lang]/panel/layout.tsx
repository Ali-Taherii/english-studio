import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { LogoutButton } from "@/components/LogoutButton";
import { SideNav, type NavItem } from "@/components/SideNav";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary();
  return { title: t.panel.metaTitle, robots: { index: false } };
}

const navItems = (locale: Locale, t: Dictionary["panel"]["nav"]): NavItem[] => [
  { href: `/${locale}/panel`, label: t.overview },
  { href: `/${locale}/panel/classes`, label: t.classes },
  { href: `/${locale}/panel/calendar`, label: t.calendar },
  { href: `/${locale}/panel/grading`, label: t.grading },
  { href: `/${locale}/panel/students`, label: t.students },
  { href: `/${locale}/panel/leads`, label: t.leads },
  { href: `/${locale}/panel/tests`, label: t.tests },
  { href: `/${locale}/panel/packages`, label: t.packages },
  { href: `/${locale}/panel/settings`, label: t.settings },
];

// Frame around every teacher page. It checks nobody on behalf of the pages: each one calls
// requireUser(locale, "teacher") itself before it reads anything.
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const t = await getDictionary();
  const items = navItems(locale, t.panel.nav);
  const logout = <LogoutButton locale={locale} label={t.auth.logout} />;

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <Suspense fallback={<div className="bg-brand md:w-60" />}>
        <NavWithCounts locale={locale} items={items} label={t.panel.title}>
          {logout}
        </NavWithCounts>
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col gap-6 px-5 py-8 md:px-8">
        {children}
      </div>
    </div>
  );
}

type NavProps = { locale: Locale; items: NavItem[]; label: string; children: ReactNode };

async function NavWithCounts({ locale, items, label, children }: NavProps) {
  await requireUser(locale, "teacher");
  const db = await userClient();
  const head = { count: "exact", head: true } as const;
  const [grading, leads, tests] = await Promise.all([
    db.from("submissions").select("id", head).eq("status", "submitted"),
    db.from("leads").select("id", head).eq("status", "new"),
    db.from("test_attempts").select("id", head).eq("status", "submitted").not("writing_answer", "is", null),
  ]);
  const counts: Record<string, number | null> = { grading: grading.count, leads: leads.count, tests: tests.count };
  const withCounts = items.map((item) => {
    const count = counts[item.href.split("/").pop() ?? ""];
    return count ? { ...item, count: formatNumber(locale, count) } : item;
  });
  return (
    <SideNav items={withCounts} label={label} dark>
      {children}
    </SideNav>
  );
}
