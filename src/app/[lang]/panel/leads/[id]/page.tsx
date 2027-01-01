import Link from "next/link";
import { notFound } from "next/navigation";
import { Form } from "@/components/Form";
import { page } from "@/components/page";
import { Empty, Field, Level, LevelSelect, PageHead, Pill, Section } from "@/components/ui";
import { buttonStyle, grid, textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { must, uuidPattern } from "@/lib/forms";
import { formatDateTime } from "@/lib/time";
import { convertLead, setLeadStatus } from "../actions";

export default page(async function Lead({ params }: PageProps<"/[lang]/panel/leads/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const db = await userClient();
  const lead = must(await db.from("leads").select("*, packages(title)").eq("id", id).maybeSingle());
  if (!lead) notFound();

  const pattern = lead.email.replace(/[\\%_]/g, "\\$&");
  const history = must(
    await db
      .from("leads")
      .select("id, source, message, created_at, packages(title), test_attempts(id, status, auto_level, final_level, submitted_at)")
      .ilike("email", pattern)
      .order("created_at", { ascending: false }),
  );
  const tests = history
    .flatMap((row) => row.test_attempts)
    .filter((test) => test.submitted_at)
    .sort((a, b) => String(b.submitted_at).localeCompare(String(a.submitted_at)));
  const level = tests[0] ? (tests[0].final_level ?? tests[0].auto_level) : null;
  const when = (date: string) => formatDateTime(locale, date, user.timezone);
  const l = t.panel.leads;

  return (
    <>
      <PageHead title={lead.full_name} back={{ href: `/${locale}/panel/leads?status=${lead.status}`, label: l.title }}>
        <Pill tone={lead.status === "new" ? "warn" : "brand"}>{l.status[lead.status]}</Pill>
      </PageHead>

      <p className="flex flex-wrap gap-x-6 gap-y-1">
        <a href={`mailto:${lead.email}`} className={textLink}>
          <bdi>{lead.email}</bdi>
        </a>
        {lead.phone && (
          <a href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`} className={textLink}>
            <bdi dir="ltr">{lead.phone}</bdi>
          </a>
        )}
        <span className="text-ink-muted">{t.ui.languages[lead.locale]}</span>
      </p>

      {lead.student_id ? (
        <Link href={`/${locale}/panel/students/${lead.student_id}`} className={`${buttonStyle.secondary} self-start`}>
          {l.openStudent}
        </Link>
      ) : (
        <>
          <Form
            action={setLeadStatus}
            saved={false}
            submit={[
              ...(lead.status === "new" ? [{ label: l.markContacted, value: "contacted", variant: "secondary" as const }] : []),
              lead.status === "archived"
                ? { label: l.reopen, value: "new", variant: "link" as const }
                : { label: l.archive, value: "archived", variant: "link" as const },
            ]}
          >
            <input type="hidden" name="id" value={lead.id} />
          </Form>
          <Section title={l.convertTitle}>
            <p className="text-sm text-ink-muted">{l.convertLead}</p>
            <Form action={convertLead} submit={l.sendInvite} saved={false}>
              <input type="hidden" name="id" value={lead.id} />
              <div className={grid}>
                <Field label={t.ui.name} name="name" required maxLength={120} defaultValue={lead.full_name} />
                <Field label={t.ui.email} name="email" type="email" dir="ltr" required defaultValue={lead.email} />
                <LevelSelect label={t.ui.level} name="level" none={t.ui.none} defaultValue={level ?? ""} />
              </div>
            </Form>
          </Section>
        </>
      )}

      <Section title={l.tests}>
        {tests.length === 0 && <Empty>{t.panel.tests.empty}</Empty>}
        <ul className="flex flex-col gap-2">
          {tests.map((test) => (
            <li key={test.id} className="flex flex-wrap items-center gap-3">
              <Level level={test.final_level ?? test.auto_level} />
              <span className="text-ink-muted">{when(String(test.submitted_at))}</span>
              <Link href={`/${locale}/panel/tests/${test.id}`} className={textLink}>
                {t.ui.open}
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={l.others}>
        <ul className="flex flex-col divide-y divide-border">
          {history.map((row) => (
            <li key={row.id} className="flex flex-col gap-1 py-3">
              <span className="flex flex-wrap items-center gap-3 text-sm text-ink-muted">
                <Pill>{l.source[row.source]}</Pill>
                {when(row.created_at)}
                {row.packages && (
                  <span>
                    {l.package}: <bdi>{(row.packages.title as Record<string, string>)[locale]}</bdi>
                  </span>
                )}
              </span>
              {row.message && (
                <p dir="auto" className="whitespace-pre-wrap">
                  {row.message}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
});
