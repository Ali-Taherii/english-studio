import { notFound } from "next/navigation";
import { Form } from "@/components/Form";
import { page } from "@/components/page";
import { Area, Empty, Level, LevelSelect, PageHead, Section } from "@/components/ui";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must, uuidPattern } from "@/lib/forms";
import { formatDateTime } from "@/lib/time";
import { reviewTest } from "../actions";

export default page(async function TestReview({ params }: PageProps<"/[lang]/panel/tests/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const db = await userClient();
  const attempt = must(
    await db.from("test_attempts").select("*, test_answers(is_correct)").eq("id", id).neq("status", "started").maybeSingle(),
  );
  if (!attempt) notFound();
  const p = t.panel.tests;

  return (
    <>
      <PageHead
        title={attempt.full_name ?? ""}
        lead={<bdi>{attempt.email}</bdi>}
        back={{ href: `/${locale}/panel/tests`, label: p.title }}
      />
      <Section title={p.auto}>
        <p className="flex flex-wrap items-center gap-3">
          <Level level={attempt.auto_level} />
          {fill(p.score, {
            correct: formatNumber(locale, attempt.auto_score ?? 0),
            total: formatNumber(locale, attempt.test_answers.length),
          })}
          {attempt.submitted_at && (
            <span className="text-ink-muted">{formatDateTime(locale, attempt.submitted_at, user.timezone)}</span>
          )}
        </p>
      </Section>
      <Section title={p.writing}>
        {attempt.writing_answer ? (
          <>
            <p lang="en" dir="ltr" className="text-sm text-ink-muted">
              {attempt.writing_prompt}
            </p>
            <p dir="auto" className="whitespace-pre-wrap rounded-md bg-surface-100 p-4">
              {attempt.writing_answer}
            </p>
          </>
        ) : (
          <Empty>{p.noWriting}</Empty>
        )}
        <Form action={reviewTest} submit={p.send}>
          <input type="hidden" name="id" value={id} />
          <LevelSelect
            label={p.final}
            name="level"
            required
            defaultValue={attempt.final_level ?? attempt.auto_level ?? "A1"}
            className="max-w-48"
          />
          <Area label={p.comment} name="comment" defaultValue={attempt.teacher_comment ?? ""} />
        </Form>
      </Section>
    </>
  );
});
