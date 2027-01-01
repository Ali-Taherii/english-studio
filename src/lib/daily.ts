import { adminClient } from "@/lib/auth/supabase";
import { formatDate, formatNumber } from "@/lib/format";
import { must } from "@/lib/forms";
import { notify, teacherReader, toReader } from "@/lib/notify";
import { addDays, defaultTimezone, formatDateTime, formatTime, fromLocalInput, toLocalDay } from "@/lib/time";

const HOUR = 60 * 60 * 1000;

// The morning run (S22, S24). It runs as the server, not as a person, so it uses the service
// role. Nobody gets the same reminder twice: see dedupeKey in notify().
export async function runDailyJobs() {
  const expired = must(await adminClient().rpc("expire_packages"));
  const reminders = await remindHomework();
  const packages = await remindPackages();
  const digest = await sendDigest();
  return { expired, reminders, packages, digest };
}

// "24 hours before": the job runs once a day, so it takes everything due in the next 36 hours.
// That way each reminder arrives between 12 and 36 hours before the deadline.
async function remindHomework(): Promise<number> {
  const db = adminClient();
  const now = Date.now();
  const due = must(
    await db
      .from("assignments")
      .select(
        "id, title, due_at, class_id, submissions(id, status, profiles(id, full_name, email, locale, timezone, is_active, class_members(class_id, left_at)))",
      )
      .not("published_at", "is", null)
      .gt("due_at", new Date(now).toISOString())
      .lte("due_at", new Date(now + 36 * HOUR).toISOString()),
  );

  let sent = 0;
  for (const homework of due) {
    for (const { id, status, profiles } of homework.submissions) {
      const inClass = profiles.class_members.some((member) => member.class_id === homework.class_id && !member.left_at);
      if (status === "submitted" || status === "graded" || !profiles.is_active || !inClass) continue;
      const ok = await notify({
        notice: "homeworkDueSoon",
        to: toReader(profiles),
        values: (to) => ({
          title: homework.title,
          due: formatDateTime(to.locale, homework.due_at!, to.timezone ?? defaultTimezone),
        }),
        path: `/dashboard/homework/${id}`,
        ref: { table: "submissions", id },
        // With the deadline in the key, a homework that is moved gets a new reminder.
        dedupeKey: `due_soon:${id}:${homework.due_at}`,
      });
      if (ok) sent++;
    }
  }
  return sent;
}

// Two lessons left, or a week before the end: the student and the teacher each get one email.
async function remindPackages(): Promise<number> {
  const db = adminClient();
  const active = must(
    await db
      .from("student_packages")
      .select("id, student_id, lessons_total, lessons_used, expires_at, profiles(id, full_name, email, locale, timezone, is_active)")
      .eq("status", "active"),
  );
  const teacher = await teacherReader();
  const leftOf = (row: (typeof active)[number]) => row.lessons_total - row.lessons_used;

  let sent = 0;
  for (const row of active) {
    if (!row.profiles.is_active) continue;
    // A second package behind this one means there is nothing to renew yet.
    const total = active.filter((other) => other.student_id === row.student_id).reduce((sum, other) => sum + leftOf(other), 0);
    const low = total <= 2;
    const ending = new Date(row.expires_at).getTime() - Date.now() <= 7 * 24 * HOUR;
    if (!low && !ending) continue;

    const reason = low ? "low" : "expiring";
    const values = (to: { locale: "fa" | "en"; timezone?: string }) => ({
      left: formatNumber(to.locale, leftOf(row)),
      date: formatDate(to.locale, row.expires_at, { timeZone: to.timezone ?? defaultTimezone }),
    });
    const ref = { table: "student_packages", id: row.id };
    const student = await notify({
      notice: low ? "packageLow" : "packageExpiring",
      to: toReader(row.profiles),
      values,
      path: "/dashboard/package",
      ref,
      dedupeKey: `package_${reason}:${row.id}`,
    });
    const owner =
      teacher &&
      (await notify({
        notice: "teacherPackageEnding",
        to: teacher,
        values: (to) => ({ ...values(to), name: row.profiles.full_name }),
        path: `/panel/students/${row.student_id}`,
        ref,
        dedupeKey: `teacher_package_${reason}:${row.id}`,
      }));
    sent += Number(student) + Number(owner);
  }
  return sent;
}

// The teacher's morning email. Nothing waiting and no lessons: no email.
async function sendDigest(): Promise<boolean> {
  const teacher = await teacherReader();
  if (!teacher) return false;
  const db = adminClient();
  const timezone = teacher.timezone ?? defaultTimezone;
  const today = toLocalDay(new Date(), timezone);
  const head = { count: "exact", head: true } as const;
  const [lessons, grade, tests, leads] = await Promise.all([
    db
      .from("lessons")
      .select("starts_at, classes(name)")
      .eq("status", "scheduled")
      .gte("starts_at", fromLocalInput(`${today}T00:00`, timezone)!.toISOString())
      .lt("starts_at", fromLocalInput(`${addDays(today, 1)}T00:00`, timezone)!.toISOString())
      .order("starts_at")
      .then(must),
    db.from("submissions").select("id", head).eq("status", "submitted"),
    db.from("test_attempts").select("id", head).eq("status", "submitted").not("writing_answer", "is", null),
    db.from("leads").select("id", head).eq("status", "new"),
  ]);
  const counts = { lessons: lessons.length, grade: grade.count ?? 0, tests: tests.count ?? 0, leads: leads.count ?? 0 };
  if (Object.values(counts).every((count) => count === 0)) return false;

  return notify({
    notice: "teacherDigest",
    to: teacher,
    values: (to) => Object.fromEntries(Object.entries(counts).map(([key, count]) => [key, formatNumber(to.locale, count)])),
    path: "/panel",
    note: lessons.map((lesson) => `${formatTime(teacher.locale, lesson.starts_at, timezone)} ${lesson.classes.name}`).join("\n"),
    dedupeKey: `digest:${today}`,
  });
}
