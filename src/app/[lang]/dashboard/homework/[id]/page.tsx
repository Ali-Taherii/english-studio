import { notFound } from "next/navigation";
import { FileList } from "@/components/FileList";
import { page } from "@/components/page";
import { Empty, PageHead, Pill, Section } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { answerText, correctText } from "@/lib/answers";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must, uuidPattern } from "@/lib/forms";
import { accept, fileLinks, type FileRow } from "@/lib/homework-files";
import { isClosed, isOverdue, isToDo, type MyHomework, type MyQuestion } from "@/lib/student";
import { formatDateTime } from "@/lib/time";
import { Work } from "./Work";

// One homework: to do it (S12, S15), to see it was handed in, or to read the feedback (S16).
export default page(async function HomeworkPage({ params }: PageProps<"/[lang]/dashboard/homework/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "student");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const db = await userClient();
  const [work, questions, materials, uploads] = await Promise.all([
    db.from("my_homework").select("*").eq("id", id).maybeSingle().then(must) as Promise<MyHomework | null>,
    db.from("my_homework_questions").select("*").eq("submission_id", id).order("position").then(must) as unknown as Promise<MyQuestion[]>,
    db.from("my_homework_files").select("*").eq("submission_id", id).then(must) as unknown as Promise<FileRow[]>,
    db.from("my_submission_files").select("*").eq("submission_id", id).order("created_at").then(must) as unknown as Promise<
      (FileRow & { attempt: number })[]
    >,
  ]);
  if (!work) notFound();

  const h = t.dashboard.homework;
  const number = (value: number) => formatNumber(locale, value);
  const editing = isToDo(work) && !isClosed(work);
  const current = work.attempt + (work.status === "resubmit_requested" ? 1 : 0);
  const [materialLinks, uploadLinks] = await Promise.all([
    fileLinks(materials),
    fileLinks(uploads.filter((file) => file.attempt === current)),
  ]);
  const due = work.due_at
    ? fill(isToDo(work) && isOverdue(work) ? h.overdue : h.due, { date: formatDateTime(locale, work.due_at, user.timezone) })
    : h.noDue;

  return (
    <>
      <PageHead
        title={work.title}
        lead={
          <>
            <bdi>{work.class_name}</bdi> · {due} · {fill(t.ui.points, { count: number(work.max_score) })}
          </>
        }
        back={{ href: `/${locale}/dashboard/homework`, label: h.title }}
      >
        <span className="flex gap-2">
          <Pill tone={work.status === "graded" ? "brand" : "plain"}>{t.ui.homeworkStatus[work.status]}</Pill>
          {work.is_late && <Pill tone="warn">{t.ui.late}</Pill>}
        </span>
      </PageHead>

      {(work.status === "graded" || work.feedback) && (
        <Section title={h.feedback}>
          {work.score !== null && (
            <strong className="text-2xl">{fill(h.score, { score: number(work.score), max: number(work.max_score) })}</strong>
          )}
          {work.feedback && (
            <p dir="auto" className="whitespace-pre-wrap">
              {work.feedback}
            </p>
          )}
        </Section>
      )}

      <Section title={t.panel.homework.instructions}>
        <p dir="auto" className="whitespace-pre-wrap">
          {work.instructions}
        </p>
        {materialLinks.length > 0 && (
          <>
            <h3 className="text-sm font-semibold">{h.materials}</h3>
            <FileList files={materialLinks} />
          </>
        )}
      </Section>

      {editing ? (
        <Work
          submission={work.id}
          locale={locale}
          initial={{
            text: work.text_answer ?? "",
            answers: Object.fromEntries(
              questions.flatMap((q) => (typeof q.answer === "number" || typeof q.answer === "string" ? [[q.id, q.answer]] : [])),
            ),
          }}
          questions={questions.map((q, index) => ({
            id: q.id,
            type: q.type,
            prompt: q.prompt,
            options: Array.isArray(q.options) ? q.options.map(String) : [],
            heading: fill(h.question, { number: number(index + 1), total: number(questions.length) }),
          }))}
          files={uploadLinks}
          accept={work.allow_files ? accept : null}
          t={h}
          ui={t.ui}
          messages={t.errors}
        />
      ) : (
        <>
          {isClosed(work) && <p className="font-semibold text-danger">{h.closed}</p>}
          {work.status === "submitted" && work.submitted_at && (
            <p className="rounded-md bg-brand-tint p-4">
              {fill(h.waiting, { date: formatDateTime(locale, work.submitted_at, user.timezone) })}
            </p>
          )}
          {questions.length > 0 && <Answers questions={questions} graded={work.status === "graded"} locale={locale} t={t} />}
          <Section title={h.yourWriting}>
            {work.text_answer ? (
              <p dir="auto" className="whitespace-pre-wrap">
                {work.text_answer}
              </p>
            ) : (
              <Empty>{h.empty}</Empty>
            )}
          </Section>
          {uploadLinks.length > 0 && (
            <Section title={h.yourFiles}>
              <FileList files={uploadLinks} />
            </Section>
          )}
        </>
      )}
    </>
  );
});

function Answers({ questions, graded, locale, t }: { questions: MyQuestion[]; graded: boolean; locale: Locale; t: Dictionary }) {
  const h = t.dashboard.homework;
  return (
    <Section title={t.panel.grading.quiz}>
      <ol className="flex flex-col divide-y divide-border">
        {questions.map((q, index) => {
          const correct = correctText(q.type, q.options, q.correct_answer);
          return (
            <li key={q.id} className="flex flex-col gap-2 py-4">
              <p dir="auto" className="whitespace-pre-wrap font-semibold">
                {formatNumber(locale, index + 1)}. {q.prompt}
              </p>
              <p dir="auto" className="whitespace-pre-wrap rounded-sm bg-surface-100 p-3">
                {answerText(q.type, q.options, q.answer) || <span className="text-ink-muted">{t.panel.grading.noAnswer}</span>}
              </p>
              {graded && (
                <p className="flex flex-wrap items-center gap-3 text-sm">
                  {q.is_correct !== null && <Pill tone={q.is_correct ? "brand" : "danger"}>{q.is_correct ? h.right : h.wrong}</Pill>}
                  {correct && (
                    <span className="text-ink-muted">
                      <bdi>{fill(t.panel.grading.correct, { answer: correct })}</bdi>
                    </span>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </Section>
  );
}
