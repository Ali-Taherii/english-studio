"use server";

import { redirect } from "next/navigation";
import { teacherAction } from "@/lib/auth/action";
import { inviteStudent, resendInvite } from "@/lib/auth/invite";
import { emailPattern, field, id, levelOrNull, localeOf, must, oneOf, required, UserError } from "@/lib/forms";
import { addDays, defaultTimezone, fromLocalInput, isTimezone } from "@/lib/time";

// S8: someone who never filled in a form (wrote on WhatsApp, for example).
export const addStudent = teacherAction(async ({ form }) => {
  const email = field(form, "email", 254).toLowerCase();
  if (!emailPattern.test(email)) throw new UserError("email");
  const invited = await inviteStudent({
    email,
    fullName: required(form, "name", 120),
    level: levelOrNull(form),
    locale: oneOf(form, "student_locale", ["fa", "en"]),
    phone: field(form, "phone", 40) || null,
  });
  if (!invited.sent) return { link: invited.url };
  redirect(`/${localeOf(form)}/panel/students/${invited.studentId}`);
});

export const updateStudent = teacherAction(async ({ db, form }) => {
  const timezone = field(form, "timezone", 60);
  must(
    await db
      .from("profiles")
      .update({
        full_name: required(form, "name", 120),
        phone: field(form, "phone", 40) || null,
        level: levelOrNull(form),
        locale: oneOf(form, "student_locale", ["fa", "en"]),
        timezone: isTimezone(timezone) ? timezone : defaultTimezone,
        notes: field(form, "notes", 5000) || null,
        is_active: field(form, "active") === "on",
      })
      .eq("id", id(form))
      .eq("role", "student"),
  );
});

export const resend = teacherAction(async ({ form }) => {
  const link = await resendInvite(id(form));
  return link.sent ? {} : { link: link.url };
});

// S18: packages are granted by hand until payments exist. The number of lessons and the
// expiry are copied now, so editing the package later changes nothing for this student.
export const grantPackage = teacherAction(async ({ db, form, user }) => {
  const pkg = must(await db.from("packages").select("id, lesson_count, valid_days").eq("id", id(form, "package")).single());
  const day = field(form, "starts", 10);
  const starts = fromLocalInput(`${day}T00:00`, user.timezone);
  if (!starts) throw new UserError("date");
  const ends = fromLocalInput(`${addDays(day, pkg.valid_days)}T23:59`, user.timezone);
  must(
    await db.from("student_packages").insert({
      student_id: id(form, "student"),
      package_id: pkg.id,
      lessons_total: pkg.lesson_count,
      starts_at: starts.toISOString(),
      expires_at: ends!.toISOString(),
      note: field(form, "note", 500) || null,
    }),
  );
});

export const cancelPackage = teacherAction(async ({ db, form }) => {
  must(await db.from("student_packages").update({ status: "cancelled" }).eq("id", id(form)).eq("status", "active"));
});
