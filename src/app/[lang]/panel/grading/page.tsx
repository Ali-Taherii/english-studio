import Link from "next/link";
import { page } from "@/components/page";
import { Empty, PageHead, Pill, Table } from "@/components/ui";
import { textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must } from "@/lib/forms";
import { formatDateTime } from "@/lib/time";

// Everything handed in and not yet graded, oldest first, across classes (S14).
export default page(async function Grading() {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const db = await userClient();
  const queue = must(
    await db
      .from("submissions")
      .select("id, submitted_at, is_late, attempt, profiles(full_name), assignments(title, classes(name))")
      .eq("status", "submitted")
      .order("submitted_at"),
  );
  const g = t.panel.grading;

  return (
    <>
      <PageHead title={g.title} />
      {queue.length === 0 ? (
        <Empty>{g.empty}</Empty>
      ) : (
        <Table head={[t.ui.student, g.homework, t.ui.class, g.submitted, t.ui.status]}>
          {queue.map((row) => (
            <tr key={row.id}>
              <td>
                <bdi>{row.profiles.full_name}</bdi>
              </td>
              <td>
                <Link href={`/${locale}/panel/submissions/${row.id}`} className={textLink}>
                  <bdi>{row.assignments.title}</bdi>
                </Link>
              </td>
              <td>
                <bdi>{row.assignments.classes.name}</bdi>
              </td>
              <td className="text-ink-muted">{row.submitted_at && formatDateTime(locale, row.submitted_at, user.timezone)}</td>
              <td>
                <span className="flex gap-1">
                  {row.is_late && <Pill tone="warn">{t.ui.late}</Pill>}
                  {row.attempt > 1 && <Pill tone="brand">{fill(g.attempt, { count: formatNumber(locale, row.attempt) })}</Pill>}
                </span>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
});
