"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { teacherAction } from "@/lib/auth/action";
import { field, id, int, levelOrNull, must, oneOf, required, UserError } from "@/lib/forms";
import { formatDateTime, addDays, defaultTimezone, fromLocalInput, weekday } from "@/lib/time";
import { classReaders, notifyAll } from "@/lib/notify";

const classFields = (form: FormData) => {
  const meeting = field(form, "meeting_url", 500);
  if (meeting && !/^https?:\/\/\S+$/i.test(meeting)) throw new UserError("url");
  return {
    name: required(form, "name", 120),
    format: oneOf(form, "format", ["one_to_one", "group"]),
    level: levelOrNull(form),
    description: field(form, "description", 2000) || null,
    meeting_url: meeting || null,
  };
};

// S10
export const createClass = teacherAction(async ({ db, form, locale }) => {
  const created = must(await db.from("classes").insert(classFields(form)).select("id").single());
  redirect(`/${locale}/panel/classes/${created.id}`);
});

export const updateClass = teacherAction(async ({ db, form }) => {
  must(await db.from("classes").update(classFields(form)).eq("id", id(form)));
});

export const archiveClass = teacherAction(async ({ db, form }) => {
  const is_archived = oneOf(form, "intent", ["archive", "unarchive"]) === "archive";
  must(await db.from("classes").update({ is_archived }).eq("id", id(form)));
});

// Coming back after leaving: a new start, so lessons in between stay out of their list.
export const addMember = teacherAction(async ({ db, form }) => {
  must(
    await db
      .from("class_members")
      .upsert({ class_id: id(form), student_id: id(form, "student"), left_at: null, joined_at: new Date().toISOString() }),
  );
});

// History stays: only left_at is set.
export const removeMember = teacherAction(async ({ db, form }) => {
  must(
    await db
      .from("class_members")
      .update({ left_at: new Date().toISOString() })
      .eq("class_id", id(form))
      .eq("student_id", id(form, "student")),
  );
});

// S19: one lesson, or the same time on chosen weekdays for a number of weeks. Each date is
// converted on its own, so the clock time stays the same when the clocks change.
export const scheduleLessons = teacherAction(async ({ db, form, user }) => {
  const class_id = id(form);
  const first = field(form, "first", 16);
  if (!fromLocalInput(first, user.timezone)) throw new UserError("date");
  const weeks = int(form, "weeks", 1, 52);
  const duration_min = int(form, "duration", 10, 480);
  const [day, time] = first.split("T");

  const chosen = form.getAll("days").map(Number).filter((d) => d >= 0 && d <= 6);
  const days = new Set(chosen.length > 0 ? chosen : [weekday(day)]);
  const dates =
    weeks === 1
      ? [day]
      : Array.from({ length: weeks * 7 }, (_, index) => addDays(day, index)).filter((date) => days.has(weekday(date)));

  must(
    await db.from("lessons").insert(
      dates.map((date) => ({
        class_id,
        duration_min,
        starts_at: fromLocalInput(`${date}T${time}`, user.timezone)!.toISOString(),
      })),
    ),
  );
});

export const rescheduleLesson = teacherAction(async ({ db, form, user }) => {
  const starts = fromLocalInput(field(form, "starts", 16), user.timezone);
  if (!starts) throw new UserError("date");
  must(
    await db
      .from("lessons")
      .update({ starts_at: starts.toISOString(), duration_min: int(form, "duration", 10, 480) })
      .eq("id", id(form))
      .eq("status", "scheduled"),
  );
});

// Cancelling uses no credit (S19). A lesson with attendance can't be cancelled; correct the marks instead.
export const cancelLesson = teacherAction(async ({ db, form }) => {
  const lesson = must(
    await db
      .from("lessons")
      .update({ status: "cancelled" })
      .eq("id", id(form))
      .eq("status", "scheduled")
      .select("id, class_id, starts_at, classes(name)")
      .maybeSingle(),
  );
  if (!lesson) throw new UserError("not_found");

  after(async () => {
    await notifyAll(await classReaders(lesson.class_id), {
      notice: "lessonCancelled",
      values: (to) => ({
        class: lesson.classes.name,
        date: formatDateTime(to.locale, lesson.starts_at, to.timezone ?? defaultTimezone),
      }),
      path: "/dashboard/lessons",
      ref: { table: "lessons", id: lesson.id },
    });
  });
});

// S20: marks, credits and the lesson's status are saved together by the database.
export const markAttendance = teacherAction(async ({ db, form }) => {
  const lesson = id(form);
  const marks = Object.fromEntries(
    [...form.keys()]
      .filter((name) => name.startsWith("mark:"))
      .map((name) => [name.slice(5), oneOf(form, name, ["present", "absent", "excused"])]),
  );
  const homework = field(form, "homework", 40);
  if (homework) must(await db.from("assignments").update({ lesson_id: lesson }).eq("id", homework));

  const unpaid = must(
    await db.rpc("mark_attendance", {
      p_lesson: lesson,
      p_marks: marks,
      p_topic: field(form, "topic", 200),
      p_notes: field(form, "notes", 5000),
    }),
  );
  return { unpaid };
});
