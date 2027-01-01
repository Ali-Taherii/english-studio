"use server";

import { redirect } from "next/navigation";
import { adminClient } from "@/lib/auth/supabase";
import { teacherAction } from "@/lib/auth/action";
import { inviteStudent } from "@/lib/auth/invite";
import { emailPattern, field, id, levelOrNull, must, oneOf, required, UserError } from "@/lib/forms";

// S7: move a lead along.
export const setLeadStatus = teacherAction(async ({ db, form }) => {
  const status = oneOf(form, "intent", ["new", "contacted", "archived"]);
  must(await db.from("leads").update({ status }).eq("id", id(form)).neq("status", "converted"));
});

// S8: a lead becomes a student. Their other messages and tests come along.
export const convertLead = teacherAction(async ({ db, form, locale }) => {
  const lead = must(await db.from("leads").select("id, email, phone, locale").eq("id", id(form)).single());
  const email = field(form, "email", 254).toLowerCase();
  if (!emailPattern.test(email)) throw new UserError("email");

  const invited = await inviteStudent({
    email,
    fullName: required(form, "name", 120),
    level: levelOrNull(form),
    locale: lead.locale,
    phone: lead.phone,
  });

  // Every lead with this email, in whatever case it was typed.
  const all = must(await db.from("leads").select("id, email").ilike("email", lead.email.replace(/[\\%_]/g, "\\$&")));
  const ids = [...new Set([lead.id, ...all.map((row) => row.id)])];
  must(await db.from("leads").update({ status: "converted", student_id: invited.studentId }).in("id", ids));
  must(await adminClient().from("test_attempts").update({ student_id: invited.studentId }).in("lead_id", ids));

  if (!invited.sent) return { link: invited.url };
  redirect(`/${locale}/panel/students/${invited.studentId}`);
});
