import { site } from "@/config/site";
import type { Locale } from "@/i18n/config";
import { fill } from "@/i18n/fill";
import { loadDictionary, type Dictionary } from "@/i18n/load";
import { adminClient } from "@/lib/auth/supabase";
import { sendEmail } from "@/lib/email";

// Emails to students and the teacher, in the reader's language (L3). Wording lives in the
// message files under emails.notices; {placeholders} come from `values`.

export type Notice = keyof Dictionary["emails"]["notices"];
export type Reader = { id?: string; name: string; email: string; locale: Locale; timezone?: string };

type Person = { id: string; full_name: string; email: string; locale: Locale; timezone: string };
export const toReader = ({ full_name, ...person }: Person): Reader => ({ ...person, name: full_name });

type Options = {
  notice: Notice;
  to: Reader;
  // Called with the reader, so dates and numbers come out in their language and timezone.
  values: (to: Reader) => Record<string, string>;
  path: string; // page the button opens, without the language: "/dashboard/homework"
  note?: string | null; // free text from the teacher, shown as it was written
  ref?: { table: string; id: string };
  dedupeKey?: string;
};

export async function notify({ notice, to, values, path, note, ref, dedupeKey }: Options): Promise<boolean> {
  if (dedupeKey) {
    const { data } = await adminClient().from("email_log").select("id").eq("dedupe_key", dedupeKey).maybeSingle();
    if (data) return false;
  }
  const { notices } = (await loadDictionary(to.locale)).emails;
  const t = notices[notice];
  const filled = { name: to.name, ...values(to) };
  return sendEmail({
    to: to.email,
    subject: fill(t.subject, filled),
    intro: fill(t.intro, filled),
    action: { label: t.button, url: `${site.url}/${to.locale}${path}` },
    rows: note ? [{ label: t.note, value: note }] : [],
    locale: to.locale,
    template: notice,
    profileId: to.id,
    ref,
    dedupeKey,
  });
}

// One after the other: the email provider limits how many go out per second.
export async function notifyAll(people: Reader[], options: Omit<Options, "to" | "dedupeKey">) {
  for (const to of people) await notify({ ...options, to });
}

export async function classReaders(classId: string): Promise<Reader[]> {
  const { data } = await adminClient()
    .from("class_members")
    .select("profiles(id, full_name, email, locale, timezone, is_active)")
    .eq("class_id", classId)
    .is("left_at", null);
  return (data ?? []).flatMap(({ profiles }) => (profiles.is_active ? [toReader(profiles)] : []));
}

export async function teacherReader(): Promise<Reader | null> {
  const { data } = await adminClient()
    .from("profiles")
    .select("id, full_name, email, locale, timezone")
    .eq("role", "teacher")
    .eq("is_active", true)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  // TEACHER_EMAIL wins, as it does for contact-form messages.
  return data && { ...toReader(data), email: process.env.TEACHER_EMAIL || data.email };
}
