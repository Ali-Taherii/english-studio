"use server";

import { redirect } from "next/navigation";
import { studentAction, teacherAction } from "./action";
import { adminClient } from "./supabase";
import { field, oneOf, required, UserError } from "@/lib/forms";
import { isTimezone } from "@/lib/time";

// People change these four things about themselves, and nothing else: level, notes, role and
// is_active stay with the teacher. That is why this goes through the server and not through a
// database policy on the whole row.
async function save(userId: string, form: FormData) {
  const timezone = field(form, "timezone", 60);
  if (!isTimezone(timezone)) throw new UserError("required");
  const locale = oneOf(form, "new_locale", ["fa", "en"]);
  const { error } = await adminClient()
    .from("profiles")
    .update({ full_name: required(form, "name", 120), phone: field(form, "phone", 40) || null, timezone, locale })
    .eq("id", userId);
  if (error) throw error;
  return locale;
}

export const saveTeacherSettings = teacherAction(async ({ user, form, locale }) => {
  const next = await save(user.id, form);
  if (next !== locale) redirect(`/${next}/panel/settings`);
});

export const saveStudentSettings = studentAction(async ({ user, form, locale }) => {
  const next = await save(user.id, form);
  if (next !== locale) redirect(`/${next}/dashboard/settings`);
});
