import Link from "next/link";
import { notFound } from "next/navigation";
import { gradeHomework } from "@/app/[lang]/panel/homework/actions";
import { FileList } from "@/components/FileList";
import { Form } from "@/components/Form";
import { page } from "@/components/page";
import { Area, Empty, Field, PageHead, Pill, Section } from "@/components/ui";
import { card, textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { answerText, correctText } from "@/lib/answers";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must, uuidPattern } from "@/lib/forms";
import { fileLinks } from "@/lib/homework-files";
import { formatDateTime } from "@/lib/time";

// One student's work, to grade or look back at (S14).
export default page(async function Submission({ params }: PageProps<"/[lang]/panel/submissions/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const db = await userClient();
  const work = must(
    await db
      .from("submissions")
      .select(
        "*, profiles(id, full_name), assignments(id, title, max_score, assignment_questions(*)), submission_answers(*), submission_files(*)",
      )
      .eq("id", id)
      .maybeSingle(),
  );
  if (!work) notFound();

  const questions = work.assignments.assignment_questions.toSorted((a, b) => a.position - b.position);
  const answers = new Map(work.submission_answers.map((row) => [row.question_id, row]));
  const total = questions.reduce((sum, question) => sum + question.points, 0);
  const attempts = [...Map.groupBy(work.submission_files, (file) => file.attempt)].sort(([a], [b]) => b - a);
  const files = await Promise.all(attempts.map(async ([attempt, rows]) => ({ attempt, links: await fileLinks(rows) })));
  const number = (value: number) => formatNumber(locale, value);
  const g = t.panel.grading;
  const open = work.status === "submitted" || work.status === "graded";

  const quiz = questions.length > 0 && (
    <Section title={g.quiz}>
      {work.auto_score !== null && (
        <p className="text-ink-muted">{fill(g.autoScore, { score: number(work.auto_score), total: number(total) })}</p>
      )}
      <ol className="flex flex-col divide-y divide-border">
        {questions.map((question, index) => {
          const row = answers.get(question.id);
          const text = answerText(question.type, question.options, row?.answer);
          const correct = correctText(question.type, question.options, question.correct_answer);
          return (
            <li key={question.id} className="flex flex-col gap-2 py-4">
              <p dir="auto" className="whitespace-pre-wrap font-semibold">
                {number(index + 1)}. {question.prompt}
              </p>
              <p dir="auto" className="whitespace-pre-wrap rounded-sm bg-surface-100 p-3">
                {text || <span className="text-ink-muted">{g.noAnswer}</span>}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                {row && row.is_correct !== null && (
                  <Pill tone={row.is_correct ? "brand" : "danger"}>
                    {row.is_correct ? t.dashboard.homework.right : t.dashboard.homework.wrong}
                  </Pill>
                )}
                {correct && (
                  <span className="text-ink-muted">
                    <bdi>{fill(g.correct, { answer: correct })}</bdi>
                  </span>
                )}
                {row && open && (
                  <label className="ms-auto flex items-center gap-2">
                    {t.panel.homework.pointsLabel}
                    <input
                      name={`points:${question.id}`}
                      inputMode="numeric"
                      dir="ltr"
                      defaultValue={row.points_awarded ?? ""}
                      className="w-16 rounded-sm border border-border px-2 py-1.5 text-center"
                    />
                    / {number(question.points)}
                  </label>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Section>
  );

  const rest = (
    <>
      <Section title={g.text}>
        {work.text_answer ? (
          <p dir="auto" className="whitespace-pre-wrap">
            {work.text_answer}
          </p>
        ) : (
          <Empty>{g.nothing}</Empty>
        )}
      </Section>
      {files.length > 0 && (
        <Section title={t.ui.files}>
          {files.map(({ attempt, links }) => (
            <div key={attempt} className="flex flex-col gap-2">
              {(files.length > 1 || attempt > 1) && (
                <h3 className="text-sm font-semibold">{fill(g.attempt, { count: number(attempt) })}</h3>
              )}
              <FileList files={links} />
            </div>
          ))}
        </Section>
      )}
    </>
  );

  return (
    <>
      <PageHead
        title={work.assignments.title}
        lead={
          <>
            <Link href={`/${locale}/panel/students/${work.profiles.id}`} className={textLink}>
              <bdi>{work.profiles.full_name}</bdi>
            </Link>
            {work.submitted_at && ` · ${formatDateTime(locale, work.submitted_at, user.timezone)}`}
          </>
        }
        back={{ href: `/${locale}/panel/grading`, label: g.title }}
      >
        <span className="flex gap-2">
          <Pill tone={work.status === "submitted" ? "brand" : "plain"}>{t.ui.homeworkStatus[work.status]}</Pill>
          {work.is_late && <Pill tone="warn">{t.ui.late}</Pill>}
          {work.attempt > 1 && <Pill>{fill(g.attempt, { count: number(work.attempt) })}</Pill>}
        </span>
      </PageHead>

      {open ? (
        <Form
          action={gradeHomework}
          saved={false}
          className="flex flex-col gap-6"
          submit={[
            { label: g.return, value: "return" },
            { label: g.resubmit, value: "resubmit", variant: "secondary" },
          ]}
        >
          <input type="hidden" name="id" value={id} />
          {quiz}
          {rest}
          <div className={card}>
            <Field
              label={fill(g.score, { max: number(work.assignments.max_score) })}
              name="score"
              inputMode="numeric"
              dir="ltr"
              className="max-w-48"
              defaultValue={work.score ?? ""}
            />
            <Area label={g.feedback} name="feedback" rows={5} maxLength={10000} defaultValue={work.feedback ?? ""} />
          </div>
        </Form>
      ) : (
        <>
          <Empty>{g.waiting}</Empty>
          {work.feedback && (
            <Section title={g.feedback}>
              <p dir="auto" className="whitespace-pre-wrap">
                {work.feedback}
              </p>
            </Section>
          )}
          {quiz}
          {rest}
        </>
      )}
    </>
  );
});
