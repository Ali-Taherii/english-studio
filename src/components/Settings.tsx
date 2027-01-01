import Link from "next/link";
import type { FormAction } from "@/components/ActionForm";
import { Form } from "@/components/Form";
import { TimezoneSelect } from "@/components/TimezoneSelect";
import { Field, PageHead, Section, Select } from "@/components/ui";
import { grid, textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser, type Role } from "@/lib/auth/session";
import { adminClient } from "@/lib/auth/supabase";

// Settings of the logged-in person (L2), the same for the teacher and for students.
export async function Settings({ role, action }: { role: Role; action: FormAction }) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, role);
  const { data } = await adminClient().from("profiles").select("phone").eq("id", user.id).single();

  return (
    <>
      <PageHead title={t.settings.title} lead={t.settings.lead} />
      <Section title={t.panel.studentsPage.profile}>
        <Form action={action} submit={t.ui.save}>
          <div className={grid}>
            <Field label={t.ui.name} name="name" required maxLength={120} defaultValue={user.fullName} />
            <Field label={t.ui.phone} name="phone" type="tel" dir="ltr" defaultValue={data?.phone ?? ""} />
            <Select
              label={t.ui.language}
              name="new_locale"
              defaultValue={locale}
              options={(["fa", "en"] as const).map((value) => ({ value, label: t.ui.languages[value] }))}
            />
            <TimezoneSelect label={t.ui.timezone} value={user.timezone} />
          </div>
        </Form>
      </Section>
      <Section title={t.settings.password}>
        <Link href={`/${locale}/set-password`} className={textLink}>
          {t.settings.changePassword}
        </Link>
      </Section>
    </>
  );
}
