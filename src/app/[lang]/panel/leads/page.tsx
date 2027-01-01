import Link from "next/link";
import { page } from "@/components/page";
import { Empty, Level, PageHead, Pill, Table, Tabs } from "@/components/ui";
import { textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must } from "@/lib/forms";
import { formatDateTime } from "@/lib/time";

const statuses = ["new", "contacted", "converted", "archived"] as const;

// The lead inbox (S7). One line per person: several messages from one email are grouped.
export default page(async function Leads({ searchParams }: PageProps<"/[lang]/panel/leads">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const { status: wanted } = await searchParams;
  const status = statuses.find((s) => s === wanted) ?? "new";

  const db = await userClient();
  const leads = must(
    await db
      .from("leads")
      .select("id, full_name, email, source, message, created_at, packages(title), test_attempts(auto_level, final_level)")
      .eq("status", status)
      .order("created_at", { ascending: false })
      .limit(300),
  );
  const people = Map.groupBy(leads, (lead) => lead.email.toLowerCase());

  return (
    <>
      <PageHead title={t.panel.leads.title} />
      <Tabs
        label={t.ui.status}
        items={statuses.map((s) => ({
          href: `/${locale}/panel/leads?status=${s}`,
          label: t.panel.leads.status[s],
          current: s === status,
        }))}
      />
      {people.size === 0 ? (
        <Empty>{t.panel.leads.empty}</Empty>
      ) : (
        <Table head={[t.ui.name, t.ui.email, t.panel.leads.message, t.ui.date]}>
          {[...people.values()].map(([lead, ...older]) => {
            const test = lead.test_attempts.at(-1);
            return (
              <tr key={lead.id}>
                <td>
                  <Link href={`/${locale}/panel/leads/${lead.id}`} className={textLink}>
                    <bdi>{lead.full_name}</bdi>
                  </Link>
                  {older.length > 0 && (
                    <span className="block text-ink-muted">
                      {fill(t.panel.leads.messages, { count: formatNumber(locale, older.length + 1) })}
                    </span>
                  )}
                </td>
                <td>
                  <bdi>{lead.email}</bdi>
                </td>
                <td className="max-w-72">
                  <span className="flex flex-wrap items-center gap-2">
                    <Pill>{t.panel.leads.source[lead.source]}</Pill>
                    {test && <Level level={test.final_level ?? test.auto_level} />}
                  </span>
                  {lead.message && (
                    <span dir="auto" className="block truncate text-ink-muted">
                      {lead.message}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap text-ink-muted">{formatDateTime(locale, lead.created_at, user.timezone)}</td>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
});
