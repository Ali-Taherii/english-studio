import { notFound } from "next/navigation";
import { Form } from "@/components/Form";
import { page } from "@/components/page";
import { Area, Empty, Field, PageHead, Pill, Section, Select } from "@/components/ui";
import { grid } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must, uuidPattern } from "@/lib/forms";
import { formatDateTime, toLocalInput } from "@/lib/time";
import { cancelLesson, markAttendance, rescheduleLesson } from "../../classes/actions";

// One lesson: move it, cancel it, or mark attendance (S19, S20).
export default page(async function Lesson({ params }: PageProps<"/[lang]/panel/lessons/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const db = await userClient();
  const lesson = must(
    await db
      .from("lessons")
      .select("*, classes(id, name, class_members(student_id, left_at, profiles(full_name))), attendance(student_id, status, student_package_id, profiles(full_name))")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!lesson) notFound();
  const homework = must(
    await db.from("assignments").select("id, title, lesson_id").eq("class_id", lesson.class_id).order("created_at", { ascending: false }),
  );

  // Current members, plus anyone already marked who has left since.
  const marks = new Map(lesson.attendance.map((row) => [row.student_id, row]));
  const people = new Map(lesson.attendance.map((row) => [row.student_id, row.profiles.full_name]));
  for (const member of lesson.classes.class_members) {
    if (!member.left_at) people.set(member.student_id, member.profiles.full_name);
  }

  const l = t.panel.lesson;
  const c = t.panel.classesPage;
  const started = new Date(lesson.starts_at) <= new Date();

  return (
    <>
      <PageHead
        title={lesson.classes.name}
        lead={`${formatDateTime(locale, lesson.starts_at, user.timezone)} · ${fill(t.ui.minutes, { count: formatNumber(locale, lesson.duration_min) })}`}
        back={{ href: `/${locale}/panel/classes/${lesson.class_id}/lessons`, label: c.tabs.lessons }}
      >
        <Pill tone={lesson.status === "cancelled" ? "danger" : "plain"}>{t.ui.lessonStatus[lesson.status]}</Pill>
      </PageHead>

      {lesson.status !== "cancelled" && (
        <Section title={l.attendance}>
          {!started ? (
            <Empty>{l.early}</Empty>
          ) : people.size === 0 ? (
            <Empty>{c.noMembers}</Empty>
          ) : (
            <>
              <p className="text-sm text-ink-muted">{l.attendanceNote}</p>
              <Form action={markAttendance} submit={l.save}>
                <input type="hidden" name="id" value={id} />
                <ul className="flex flex-col divide-y divide-border">
                  {[...people].map(([studentId, name]) => {
                    const mark = marks.get(studentId);
                    return (
                      <li key={studentId} className="py-2">
                        <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-1">
                          <legend className="float-start me-5 min-w-32 font-semibold">
                            <bdi>{name}</bdi>
                          </legend>
                          {(["present", "absent", "excused"] as const).map((status) => (
                            <label key={status} className="flex min-h-11 items-center gap-2">
                              <input
                                type="radio"
                                name={`mark:${studentId}`}
                                value={status}
                                defaultChecked={(mark?.status ?? "present") === status}
                                className="size-[18px] accent-brand"
                              />
                              {t.ui.attendance[status]}
                            </label>
                          ))}
                          {mark && mark.status !== "excused" && !mark.student_package_id && (
                            <Pill tone="danger">{t.panel.studentsPage.unpaid}</Pill>
                          )}
                        </fieldset>
                      </li>
                    );
                  })}
                </ul>
                <div className={grid}>
                  <Field label={l.topic} name="topic" maxLength={200} defaultValue={lesson.topic ?? ""} />
                  <Select
                    label={l.homework}
                    name="homework"
                    none={t.ui.none}
                    defaultValue={homework.find((item) => item.lesson_id === id)?.id ?? ""}
                    options={homework.map((item) => ({ value: item.id, label: item.title }))}
                  />
                </div>
                <Area label={l.notes} name="notes" rows={3} defaultValue={lesson.teacher_notes ?? ""} />
              </Form>
            </>
          )}
        </Section>
      )}

      {lesson.status === "scheduled" && (
        <Section title={l.reschedule}>
          <Form action={rescheduleLesson} submit={{ label: t.ui.save, variant: "secondary" }}>
            <input type="hidden" name="id" value={id} />
            <div className={grid}>
              <Field
                label={t.ui.date}
                name="starts"
                type="datetime-local"
                dir="ltr"
                required
                defaultValue={toLocalInput(lesson.starts_at, user.timezone)}
              />
              <Field label={c.duration} name="duration" inputMode="numeric" dir="ltr" required defaultValue={lesson.duration_min} />
            </div>
          </Form>
          <Form action={cancelLesson} saved={false} submit={{ label: l.cancel, variant: "danger", confirm: l.cancelConfirm }}>
            <input type="hidden" name="id" value={id} />
          </Form>
        </Section>
      )}
    </>
  );
});
