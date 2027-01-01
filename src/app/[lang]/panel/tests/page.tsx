import Link from "next/link";
import { page } from "@/components/page";
import { Empty, Level, PageHead, Pill, Table, Tabs } from "@/components/ui";
import { buttonStyle, textLink } from "@/components/styles";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { must } from "@/lib/forms";
import { formatDateTime } from "@/lib/time";

type Attempt = { status: string; writing_answer: string | null; final_level: string | null };

// What an attempt's status means to the teacher. Without a writing task nothing needs review.
const attemptStatus = (row: Attempt, t: Dictionary["panel"]["tests"]) =>
  row.final_level
    ? row.status === "result_sent"
      ? t.sent
      : t.reviewed
    : row.writing_answer
      ? t.submitted
      : t.automatic;

export default page(async function Tests({ searchParams }: PageProps<"/[lang]/panel/tests">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const all = (await searchParams).show === "all";
  const p = t.panel.tests;

  const db = await userClient();
  let query = db
    .from("test_attempts")
    .select("id, full_name, email, status, auto_level, final_level, writing_answer, submitted_at")
    .neq("status", "started")
    .order("submitted_at", { ascending: !all })
    .limit(200);
  if (!all) query = query.eq("status", "submitted").not("writing_answer", "is", null);
  const attempts = must(await query);

  return (
    <>
      <PageHead title={p.title}>
        <Link href={`/${locale}/panel/questions`} className={buttonStyle.secondary}>
          {p.questionsLink}
        </Link>
      </PageHead>
      <Tabs
        label={t.ui.status}
        items={[
          { href: `/${locale}/panel/tests`, label: p.review, current: !all },
          { href: `/${locale}/panel/tests?show=all`, label: t.ui.all, current: all },
        ]}
      />
      {attempts.length === 0 ? (
        <Empty>{p.empty}</Empty>
      ) : (
        <Table head={[t.ui.name, t.ui.level, t.ui.date, t.ui.status]}>
          {attempts.map((row) => (
            <tr key={row.id}>
              <td>
                <Link href={`/${locale}/panel/tests/${row.id}`} className={textLink}>
                  <bdi>{row.full_name}</bdi>
                </Link>
                <span className="block text-ink-muted">
                  <bdi>{row.email}</bdi>
                </span>
              </td>
              <td>
                <Level level={row.final_level ?? row.auto_level} />
              </td>
              <td className="text-ink-muted">{row.submitted_at && formatDateTime(locale, row.submitted_at, user.timezone)}</td>
              <td>
                <Pill tone={row.writing_answer && !row.final_level ? "warn" : "plain"}>{attemptStatus(row, p)}</Pill>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
});
