import Link from "next/link";
import { Form } from "@/components/Form";
import { ClassFields } from "@/components/panel/ClassFields";
import { ClassHead, loadClass } from "@/components/panel/ClassHead";
import { page } from "@/components/page";
import { Empty, Level, Section, Select } from "@/components/ui";
import { textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { must } from "@/lib/forms";
import { addMember, archiveClass, removeMember, updateClass } from "../actions";

// A class: who is in it, and its details (S10).
export default page(async function ClassPage({ params }: PageProps<"/[lang]/panel/classes/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  await requireUser(locale, "teacher");
  const db = await userClient();
  const value = await loadClass(db, (await params).id);
  const c = t.panel.classesPage;

  const students = must(
    await db.from("profiles").select("id, full_name").eq("role", "student").eq("is_active", true).order("full_name"),
  );
  const inClass = new Set(value.members.map((member) => member.id));
  const candidates = students.filter((student) => !inClass.has(student.id));

  return (
    <>
      <ClassHead value={value} tab="details" locale={locale} t={c} />

      <Section title={c.membersTitle}>
        {value.members.length === 0 && <Empty>{c.noMembers}</Empty>}
        <ul className="flex flex-col divide-y divide-border">
          {value.members.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 py-2">
              <Link href={`/${locale}/panel/students/${member.id}`} className={textLink}>
                <bdi>{member.full_name}</bdi>
              </Link>
              <Level level={member.level} />
              <Form
                action={removeMember}
                saved={false}
                className="ms-auto"
                submit={{ label: t.ui.remove, variant: "danger", confirm: c.removeConfirm }}
              >
                <input type="hidden" name="id" value={value.id} />
                <input type="hidden" name="student" value={member.id} />
              </Form>
            </li>
          ))}
        </ul>
        {candidates.length > 0 && (
          <Form action={addMember} submit={{ label: t.ui.add, variant: "secondary" }} saved={false} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="id" value={value.id} />
            <Select
              label={c.addStudent}
              name="student"
              required
              options={candidates.map((student) => ({ value: student.id, label: student.full_name }))}
            />
          </Form>
        )}
      </Section>

      <Section title={c.tabs.details}>
        <Form action={updateClass} submit={t.ui.save}>
          <input type="hidden" name="id" value={value.id} />
          <ClassFields t={t} value={value} />
        </Form>
        <Form
          action={archiveClass}
          saved={false}
          submit={
            value.is_archived
              ? { label: c.unarchive, value: "unarchive", variant: "link" }
              : { label: c.archive, value: "archive", variant: "link" }
          }
        >
          <input type="hidden" name="id" value={value.id} />
        </Form>
      </Section>
    </>
  );
});
