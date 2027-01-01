"use server";

import { teacherAction } from "@/lib/auth/action";
import { cefr, field, id, must, oneOf, required, UserError } from "@/lib/forms";
import { parseChoices } from "@/lib/choices";
import { notify } from "@/lib/notify";

// S5: the teacher's level and comment, then the email. The attempt counts as "reviewed" until
// the email has really gone out.
export const reviewTest = teacherAction(async ({ db, form }) => {
  const final_level = oneOf(form, "level", cefr);
  const teacher_comment = field(form, "comment", 5000) || null;
  const attempt = must(
    await db
      .from("test_attempts")
      .update({ final_level, teacher_comment, status: "reviewed" })
      .eq("id", id(form))
      .neq("status", "started")
      .select("id, full_name, email, locale, student_id")
      .maybeSingle(),
  );
  if (!attempt?.email) throw new UserError("not_found");

  const sent = await notify({
    notice: "testReviewed",
    to: { id: attempt.student_id ?? undefined, name: attempt.full_name ?? "", email: attempt.email, locale: attempt.locale },
    values: () => ({ level: final_level }),
    path: "/packages",
    note: teacher_comment,
    ref: { table: "test_attempts", id: attempt.id },
  });
  if (sent) {
    must(
      await db
        .from("test_attempts")
        .update({ status: "result_sent", result_sent_at: new Date().toISOString() })
        .eq("id", attempt.id),
    );
  }
});

// S6: questions are switched off, never deleted, because old answers point at them.
export const saveQuestion = teacherAction(async ({ db, form }) => {
  const { options, correct } = parseChoices(required(form, "options", 4000));
  const row = {
    level: oneOf(form, "level", cefr),
    skill: oneOf(form, "skill", ["grammar", "vocabulary", "reading"]),
    prompt: required(form, "prompt", 8000).replace(/\r\n/g, "\n"),
    options,
    correct_answer: correct,
    is_active: field(form, "active") === "on",
  };
  if (field(form, "id")) must(await db.from("test_questions").update(row).eq("id", id(form)));
  else must(await db.from("test_questions").insert(row));
});
