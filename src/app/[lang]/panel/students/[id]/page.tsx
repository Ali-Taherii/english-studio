import Link from "next/link";
import { notFound } from "next/navigation";
import { Form } from "@/components/Form";
import { Progress } from "@/components/Progress";
import { TimezoneSelect } from "@/components/TimezoneSelect";
import { page } from "@/components/page";
import { Area, Check, Disclosure, Empty, Field, Level, LevelSelect, PageHead, Pill, Section, Select, Table } from "@/components/ui";
import { grid, textLink } from "@/components/styles";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { hasLoggedIn } from "@/lib/auth/invite";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatDate, formatNumber } from "@/lib/format";
import { must, uuidPattern } from "@/lib/forms";
import { formatDateTime, toLocalDay } from "@/lib/time";
import { cancelPackage, grantPackage, resend, updateStudent } from "../actions";

export default page(async function Student({ params }: PageProps<"/[lang]/panel/students/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const db = await userClient();
  const [student, packages, owned, attendance, homework, levels, loggedIn] = await Promise.all([
    db.from("profiles").select("*").eq("id", id).eq("role", "student").maybeSingle().then(must),
    db.from("packages").select("id, title, lesson_count").order("sort_order").then(must),
    db.from("student_packages").select("*, packages(title)").eq("student_id", id).order("starts_at", { ascending: false }).then(must),
    db
      .from("attendance")
      .select("lesson_id, status, student_package_id, lessons(starts_at, topic, classes(name))")
      .eq("student_id", id)
      .then(must),
    db
      .from("submissions")
      .select("id, status, score, is_late, graded_at, assignments(title, max_score, due_at)")
      .eq("student_id", id)
      .order("updated_at", { ascending: false })
      .then(must),
    db.from("level_history").select("level, created_at").eq("student_id", id).order("created_at").then(must),
    hasLoggedIn(id),
  ]);
  if (!student) notFound();

  const s = t.panel.studentsPage;
  const title = (value: unknown) => (value as Record<Locale, string>)[locale];
  const number = (value: number) => formatNumber(locale, value);
  const lessons = attendance.toSorted((a, b) => b.lessons.starts_at.localeCompare(a.lessons.starts_at));

  return (
    <>
      <PageHead title={student.full_name} lead={<bdi>{student.email}</bdi>} back={{ href: `/${locale}/panel/students`, label: s.title }}>
        <span className="flex gap-2">
          <Level level={student.level} />
          {!student.is_active && <Pill>{s.inactive}</Pill>}
        </span>
      </PageHead>

      <Section title={s.packages}>
        {owned.length === 0 && <Empty>{s.noPackages}</Empty>}
        <ul className="flex flex-col divide-y divide-border">
          {owned.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
              <strong>
                <bdi>{title(item.packages.title)}</bdi>
              </strong>
              <Pill tone={item.status === "active" ? "brand" : "plain"}>{t.ui.packageStatus[item.status]}</Pill>
              <span>{fill(s.used, { used: number(item.lessons_used), total: number(item.lessons_total) })}</span>
              <span className="text-ink-muted">
                {fill(s.until, { date: formatDate(locale, item.expires_at, { timeZone: user.timezone }) })}
              </span>
              {item.note && (
                <span dir="auto" className="text-sm text-ink-muted">
                  {item.note}
                </span>
              )}
              {item.status === "active" && (
                <Form
                  action={cancelPackage}
                  saved={false}
                  className="ms-auto"
                  submit={{ label: s.cancelPackage, variant: "danger", confirm: s.cancelPackageConfirm }}
                >
                  <input type="hidden" name="id" value={item.id} />
                </Form>
              )}
            </li>
          ))}
        </ul>
        <Disclosure title={s.grantTitle}>
          <Form action={grantPackage} submit={s.grant} resetOnSuccess>
            <input type="hidden" name="student" value={id} />
            <div className={grid}>
              <Select
                label={s.package}
                name="package"
                required
                options={packages.map((pkg) => ({ value: pkg.id, label: `${title(pkg.title)} (${number(pkg.lesson_count)})` }))}
              />
              <Field
                label={s.starts}
                name="starts"
                type="date"
                dir="ltr"
                required
                defaultValue={toLocalDay(new Date(), user.timezone)}
              />
              <Field label={s.note} name="note" maxLength={500} />
            </div>
          </Form>
        </Disclosure>
      </Section>

      <Section title={s.progress}>
        <Progress
          scores={homework.flatMap((row) =>
            row.status === "graded" && row.score !== null && row.graded_at
              ? [{ title: row.assignments.title, score: row.score, max: row.assignments.max_score, date: row.graded_at }]
              : [],
          )}
          attendance={attendance.map((row) => row.status)}
          levels={levels}
          timezone={user.timezone}
        />
      </Section>

      <Section title={s.homework}>
        {homework.length === 0 ? (
          <Empty>{s.noHomework}</Empty>
        ) : (
          <Table head={[t.panel.grading.homework, t.ui.status, t.progress.score]}>
            {homework.map((row) => (
              <tr key={row.id}>
                <td>
                  <Link href={`/${locale}/panel/submissions/${row.id}`} className={textLink}>
                    <bdi>{row.assignments.title}</bdi>
                  </Link>
                </td>
                <td>
                  <span className="flex gap-2">
                    <Pill tone={row.status === "submitted" ? "brand" : "plain"}>{t.ui.homeworkStatus[row.status]}</Pill>
                    {row.is_late && <Pill tone="warn">{t.ui.late}</Pill>}
                  </span>
                </td>
                <td>{row.score !== null && `${number(row.score)} / ${number(row.assignments.max_score)}`}</td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section title={s.attendance}>
        {lessons.length === 0 ? (
          <Empty>{s.noAttendance}</Empty>
        ) : (
          <Table head={[t.ui.date, t.ui.class, t.ui.status]}>
            {lessons.map((row) => (
              <tr key={row.lesson_id}>
                <td>
                  <Link href={`/${locale}/panel/lessons/${row.lesson_id}`} className={textLink}>
                    {formatDateTime(locale, row.lessons.starts_at, user.timezone)}
                  </Link>
                </td>
                <td>
                  <bdi>{row.lessons.classes.name}</bdi>
                </td>
                <td>
                  <span className="flex gap-2">
                    <Pill>{t.ui.attendance[row.status]}</Pill>
                    {row.status !== "excused" && !row.student_package_id && <Pill tone="danger">{s.unpaid}</Pill>}
                  </span>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Section>

      <Section title={s.access}>
        <p className="text-ink-muted">{loggedIn ? s.hasLoggedIn : s.neverLoggedIn}</p>
        {student.is_active && (
          <Form action={resend} submit={{ label: s.resend, variant: "secondary" }}>
            <input type="hidden" name="id" value={id} />
          </Form>
        )}
      </Section>

      <Section title={s.profile}>
        <Form action={updateStudent} submit={t.ui.save}>
          <input type="hidden" name="id" value={id} />
          <div className={grid}>
            <Field label={t.ui.name} name="name" required maxLength={120} defaultValue={student.full_name} />
            <Field label={t.ui.phone} name="phone" type="tel" dir="ltr" defaultValue={student.phone ?? ""} />
            <LevelSelect label={t.ui.level} name="level" none={t.ui.none} defaultValue={student.level ?? ""} />
            <Select
              label={t.ui.language}
              name="student_locale"
              defaultValue={student.locale}
              options={(["fa", "en"] as const).map((value) => ({ value, label: t.ui.languages[value] }))}
            />
            <TimezoneSelect label={t.ui.timezone} value={student.timezone} />
          </div>
          <Area label={s.notes} name="notes" maxLength={5000} defaultValue={student.notes ?? ""} />
          <Check label={s.active} name="active" defaultChecked={student.is_active} />
        </Form>
      </Section>
    </>
  );
});
