import Link from "next/link";
import { Form } from "@/components/Form";
import { page } from "@/components/page";
import { Disclosure, Empty, Field, Level, LevelSelect, PageHead, Pill, Select, Table } from "@/components/ui";
import { grid, textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must } from "@/lib/forms";
import { addStudent } from "./actions";

export default page(async function Students() {
  const locale = await getLocale();
  const t = await getDictionary();
  await requireUser(locale, "teacher");
  const s = t.panel.studentsPage;

  const db = await userClient();
  const students = must(
    await db
      .from("profiles")
      .select(
        "id, full_name, email, level, is_active, class_members(left_at, classes(id, name, is_archived)), student_packages(status, lessons_total, lessons_used, expires_at)",
      )
      .eq("role", "student")
      .order("is_active", { ascending: false })
      .order("full_name"),
  );
  const now = new Date().toISOString();

  return (
    <>
      <PageHead title={s.title} />
      <Disclosure title={s.new}>
        <Form action={addStudent} submit={t.panel.leads.sendInvite} saved={false}>
          <div className={grid}>
            <Field label={t.ui.name} name="name" required maxLength={120} />
            <Field label={t.ui.email} name="email" type="email" dir="ltr" required />
            <Field label={t.ui.phone} name="phone" type="tel" dir="ltr" />
            <LevelSelect label={t.ui.level} name="level" none={t.ui.none} />
            <Select
              label={t.ui.language}
              name="student_locale"
              defaultValue={locale}
              options={(["fa", "en"] as const).map((value) => ({ value, label: t.ui.languages[value] }))}
            />
          </div>
        </Form>
      </Disclosure>

      {students.length === 0 ? (
        <Empty>{s.empty}</Empty>
      ) : (
        <Table head={[t.ui.name, t.ui.level, t.ui.class, s.lessonsLeft]}>
          {students.map((student) => {
            const active = student.student_packages.filter((p) => p.status === "active" && p.expires_at > now);
            const left = active.reduce((sum, p) => sum + p.lessons_total - p.lessons_used, 0);
            return (
              <tr key={student.id}>
                <td>
                  <Link href={`/${locale}/panel/students/${student.id}`} className={textLink}>
                    <bdi>{student.full_name}</bdi>
                  </Link>
                  <span className="block text-ink-muted">
                    <bdi>{student.email}</bdi>
                  </span>
                  {!student.is_active && <Pill>{s.inactive}</Pill>}
                </td>
                <td>
                  <Level level={student.level} />
                </td>
                <td>
                  {student.class_members
                    .filter((member) => !member.left_at && !member.classes.is_archived)
                    .map((member) => (
                      <span key={member.classes.id} className="block">
                        <bdi>{member.classes.name}</bdi>
                      </span>
                    ))}
                </td>
                <td className={left <= 2 ? "font-semibold text-danger" : ""}>{formatNumber(locale, left)}</td>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
});
