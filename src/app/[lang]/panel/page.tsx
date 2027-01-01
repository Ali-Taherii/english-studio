import Link from "next/link";
import { LessonList } from "@/components/panel/LessonList";
import { page } from "@/components/page";
import { Empty, Level, PageHead, Pill, Section, Stat, Table } from "@/components/ui";
import { grid, textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatDate, formatNumber } from "@/lib/format";
import { must } from "@/lib/forms";
import { addDays, formatDateTime, formatDay, fromLocalInput, startOfWeek, toLocalDay } from "@/lib/time";

const WEEKS = 8;

// Teacher's overview: what is waiting today, then how the studio is doing (S25).
export default page(async function Panel() {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");

  const today = toLocalDay(new Date(), user.timezone);
  const at = (day: string) => fromLocalInput(`${day}T00:00`, user.timezone)!.toISOString();
  const firstWeek = addDays(startOfWeek(today, locale), -7 * (WEEKS - 1));
  const now = new Date().toISOString();

  // Read as the teacher, so the database's own access rules apply to every number here.
  const db = await userClient();
  const head = { count: "exact", head: true } as const;
  const [queue, tests, leads, todays, unmarked, students, wallets, recent, takers, converted] = await Promise.all([
    db
      .from("submissions")
      .select("id, submitted_at, is_late, attempt, profiles(full_name), assignments(title)", { count: "exact" })
      .eq("status", "submitted")
      .order("submitted_at")
      .limit(5),
    db.from("test_attempts").select("id", head).eq("status", "submitted").not("writing_answer", "is", null),
    db
      .from("leads")
      .select("id, full_name, message, source, test_attempts(auto_level, final_level)", { count: "exact" })
      .eq("status", "new")
      .order("created_at", { ascending: false })
      .limit(6),
    db
      .from("lessons")
      .select("id, starts_at, status, topic, classes(name)")
      .gte("starts_at", at(today))
      .lt("starts_at", at(addDays(today, 1)))
      .order("starts_at")
      .then(must),
    db
      .from("lessons")
      .select("id, starts_at, status, topic, classes(name)")
      .eq("status", "scheduled")
      .lt("starts_at", at(today))
      .order("starts_at", { ascending: false })
      .limit(10)
      .then(must),
    db.from("profiles").select("id", head).eq("role", "student").eq("is_active", true),
    db.from("student_packages").select("student_id, lessons_total, lessons_used").eq("status", "active").gt("expires_at", now).then(must),
    db.from("leads").select("created_at").gte("created_at", at(firstWeek)).then(must),
    db.from("leads").select("id", head).eq("source", "level_test"),
    db.from("leads").select("id", head).eq("source", "level_test").eq("status", "converted"),
  ]);

  const left = new Map<string, number>();
  for (const w of wallets) left.set(w.student_id, (left.get(w.student_id) ?? 0) + w.lessons_total - w.lessons_used);
  const ending = [...left.values()].filter((count) => count <= 2).length;
  const outstanding = [...left.values()].reduce((sum, count) => sum + count, 0);

  const perWeek = new Map(Array.from({ length: WEEKS }, (_, index) => [addDays(firstWeek, index * 7), 0]));
  for (const { created_at } of recent) {
    const week = startOfWeek(toLocalDay(created_at, user.timezone), locale);
    perWeek.set(week, (perWeek.get(week) ?? 0) + 1);
  }
  const busiest = Math.max(1, ...perWeek.values());

  const number = (value: number | null) => formatNumber(locale, value ?? 0);
  const p = t.panel;
  const base = `/${locale}/panel`;
  const list = { locale, t, timezone: user.timezone };

  return (
    <>
      <PageHead title={fill(p.welcome, { name: user.fullName })} lead={formatDay(locale, today)} />

      <div className={grid}>
        <Stat label={p.toGrade} value={number(queue.count)} href={`${base}/grading`} />
        <Stat label={p.testsToReview} value={number(tests.count)} href={`${base}/tests`} />
        <Stat label={p.newLeads} value={number(leads.count)} href={`${base}/leads`} />
        <Stat label={p.endingPackages} value={number(ending)} href={`${base}/students`} tone={ending ? "danger" : undefined} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[2fr_3fr]">
        <Section title={p.todayLessons}>
          {todays.length === 0 ? <Empty>{p.noLessonsToday}</Empty> : <LessonList lessons={todays} {...list} timeOnly />}
          {unmarked.length > 0 && (
            <>
              <h3 className="font-semibold">{p.unmarked}</h3>
              <LessonList lessons={unmarked} {...list} />
            </>
          )}
        </Section>

        <Section
          title={p.grading.title}
          aside={
            <Link href={`${base}/grading`} className={textLink}>
              {t.ui.all}
            </Link>
          }
        >
          {must(queue)?.length === 0 ? (
            <Empty>{p.grading.empty}</Empty>
          ) : (
            <Table head={[t.ui.student, p.grading.homework, p.grading.submitted, ""]}>
              {must(queue).map((row) => (
                <tr key={row.id}>
                  <td>
                    <bdi>{row.profiles.full_name}</bdi>
                  </td>
                  <td>
                    <bdi>{row.assignments.title}</bdi> {row.is_late && <Pill tone="warn">{t.ui.late}</Pill>}
                  </td>
                  <td className="text-ink-muted">{row.submitted_at && formatDateTime(locale, row.submitted_at, user.timezone)}</td>
                  <td>
                    <Link href={`${base}/submissions/${row.id}`} className={textLink}>
                      {p.grading.grade}
                    </Link>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </Section>
      </div>

      <Section
        title={p.newLeads}
        aside={
          <Link href={`${base}/leads`} className={textLink}>
            {t.ui.all}
          </Link>
        }
      >
        {must(leads).length === 0 && <Empty>{p.leads.empty}</Empty>}
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-3">
          {must(leads).map((lead) => {
            const test = lead.test_attempts.at(-1);
            return (
              <li key={lead.id} className="flex flex-col gap-2 rounded-md border border-border p-4">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <Link href={`${base}/leads/${lead.id}`} className={textLink}>
                    <bdi>{lead.full_name}</bdi>
                  </Link>
                  <span className="flex gap-1">
                    <Pill>{p.leads.source[lead.source]}</Pill>
                    {test && <Level level={test.final_level ?? test.auto_level} />}
                  </span>
                </span>
                {lead.message && (
                  <span dir="auto" className="line-clamp-2 text-sm text-ink-muted">
                    {lead.message}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title={p.statsTitle}>
        <div className={grid}>
          <Stat label={p.students} value={number(students.count)} />
          <Stat label={p.creditsOutstanding} value={number(outstanding)} />
          <Stat label={p.conversion} value={`${number(converted.count)} / ${number(takers.count)}`} />
        </div>
        <figure className="flex flex-col gap-2">
          <figcaption className="font-semibold">{p.leadsPerWeek}</figcaption>
          <ol className="flex h-40 items-end">
            {[...perWeek].map(([week, count]) => {
              const label = formatDate(locale, `${week}T12:00:00Z`, { dateStyle: undefined, day: "numeric", month: "short", timeZone: "UTC" });
              return (
                <li key={week} title={`${fill(p.weekOf, { date: label })}: ${number(count)}`} className="flex h-full flex-1 flex-col items-center justify-end text-[13px]">
                  <span>{number(count)}</span>
                  <span className="w-full max-w-6 rounded-t-[4px] bg-brand" style={{ height: `${(count / busiest) * 65}%` }} />
                  <span className="w-full whitespace-nowrap border-t border-border pt-1 text-center text-[11px] text-ink-muted">{label}</span>
                </li>
              );
            })}
          </ol>
        </figure>
      </Section>
    </>
  );
});
