import Link from "next/link";
import { createHomework } from "@/app/[lang]/panel/homework/actions";
import { Form } from "@/components/Form";
import { page } from "@/components/page";
import { ClassHead, loadClass } from "@/components/panel/ClassHead";
import { HomeworkFields } from "@/components/panel/HomeworkFields";
import { Disclosure, Empty, Pill, Section, Table, type Tone } from "@/components/ui";
import { textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must } from "@/lib/forms";
import { formatDateTime } from "@/lib/time";

const tones = {
  assigned: "plain",
  in_progress: "plain",
  submitted: "brand",
  resubmit_requested: "warn",
  graded: "strong",
} satisfies Record<string, Tone>;

// Homework of one class, and who has done what (S11, S17).
export default page(async function ClassHomework({ params }: PageProps<"/[lang]/panel/classes/[id]/homework">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const db = await userClient();
  const value = await loadClass(db, (await params).id);
  const h = t.panel.homework;

  const homework = must(
    await db
      .from("assignments")
      .select("id, title, due_at, published_at, max_score, submissions(id, student_id, status, score, is_late)")
      .eq("class_id", value.id)
      .order("created_at", { ascending: false }),
  );
  const published = homework.filter((item) => item.published_at);

  return (
    <>
      <ClassHead value={value} tab="homework" locale={locale} t={t.panel.classesPage} />
      <Disclosure title={h.new}>
        <Form action={createHomework} submit={h.create} saved={false}>
          <input type="hidden" name="class" value={value.id} />
          <HomeworkFields t={t} timezone={user.timezone} />
        </Form>
      </Disclosure>

      <Section title={t.panel.classesPage.tabs.homework}>
        {homework.length === 0 && <Empty>{h.empty}</Empty>}
        <ul className="flex flex-col divide-y divide-border">
          {homework.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 py-2.5">
              <Link href={`/${locale}/panel/homework/${item.id}`} className={textLink}>
                <bdi>{item.title}</bdi>
              </Link>
              <Pill tone={item.published_at ? "brand" : "warn"}>{item.published_at ? h.published : h.draft}</Pill>
              {item.due_at && <span className="text-sm text-ink-muted">{formatDateTime(locale, item.due_at, user.timezone)}</span>}
            </li>
          ))}
        </ul>
      </Section>

      {published.length > 0 && value.members.length > 0 && (
        <Section title={h.gridTitle}>
          <Table head={[t.ui.student, ...published.map((item) => item.title)]}>
            {value.members.map((member) => (
              <tr key={member.id}>
                <th scope="row" className="px-3 py-3 text-start font-semibold">
                  <bdi>{member.full_name}</bdi>
                </th>
                {published.map((item) => {
                  const row = item.submissions.find((submission) => submission.student_id === member.id);
                  return (
                    <td key={item.id}>
                      {row && (
                        <Link href={`/${locale}/panel/submissions/${row.id}`} className="flex flex-wrap gap-1">
                          <Pill tone={tones[row.status]}>
                            {row.status === "graded" && row.score !== null
                              ? `${formatNumber(locale, row.score)} / ${formatNumber(locale, item.max_score)}`
                              : t.ui.homeworkStatus[row.status]}
                          </Pill>
                          {row.is_late && <Pill tone="warn">{t.ui.late}</Pill>}
                        </Link>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </Table>
        </Section>
      )}
    </>
  );
});
