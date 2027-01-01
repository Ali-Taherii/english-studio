import type { Locale } from "@/i18n/config";
import { UserError, type Cefr } from "@/lib/forms";
import { sendAuthLink } from "./links";
import { adminClient } from "./supabase";

// Creating student accounts (S8, S9). Uses the service role, so only call it from a teacherAction.

type Invite = { email: string; fullName: string; locale: Locale; level: Cefr | null; phone?: string | null };
export type Invited = { studentId: string; sent: boolean; url?: string };

export async function inviteStudent({ email, fullName, locale, level, phone }: Invite): Promise<Invited> {
  const admin = adminClient();
  const { data: existing } = await admin.from("profiles").select("id, role").eq("email", email).maybeSingle();
  if (existing?.role === "teacher") throw new UserError("is_teacher");
  // Already a student: use that account, no second invite.
  if (existing) return { studentId: existing.id, sent: true };

  const link = await sendAuthLink({ kind: "invite", email, locale, fullName });
  const { data: created } = await admin.from("profiles").select("id").eq("email", email).maybeSingle();
  if (!link || !created) throw new Error(`Could not create an account for a new student`);
  await admin.from("profiles").update({ level, phone: phone ?? null }).eq("id", created.id);
  return { studentId: created.id, sent: link.sent, url: link.url };
}

// A fresh link for someone whose invite ran out. Once the account exists Supabase treats a new
// invite as a duplicate, so this is a reset link, which also ends at "choose a password".
export async function resendInvite(studentId: string): Promise<{ sent: boolean; url: string }> {
  const { data } = await adminClient()
    .from("profiles")
    .select("id, email, locale, is_active")
    .eq("id", studentId)
    .eq("role", "student")
    .maybeSingle();
  if (!data?.is_active) throw new UserError("not_found");
  const link = await sendAuthLink({ kind: "recovery", email: data.email, locale: data.locale, profileId: data.id });
  if (!link) throw new Error("Could not create a login link");
  return link;
}

export async function hasLoggedIn(studentId: string): Promise<boolean> {
  const { data } = await adminClient().auth.admin.getUserById(studentId);
  return Boolean(data.user?.last_sign_in_at);
}
