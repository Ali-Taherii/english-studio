import { notFound } from "next/navigation";
import { FileList } from "@/components/FileList";
import { FileUpload } from "@/components/FileUpload";
import { Form } from "@/components/Form";
import { page } from "@/components/page";
import { HomeworkFields } from "@/components/panel/HomeworkFields";
import { Area, Disclosure, Empty, Field, PageHead, Pill, Section, Select } from "@/components/ui";
import { grid } from "@/components/styles";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { printChoices } from "@/lib/choices";
import type { Tables } from "@/lib/database.types";
import { formatNumber } from "@/lib/format";
import { must, uuidPattern } from "@/lib/forms";
import { accept, fileLinks } from "@/lib/homework-files";
import {
  deleteHomework,
  deleteHomeworkQuestion,
  finishHomeworkFile,
  prepareHomeworkFile,
  publishHomework,
  removeHomeworkFile,
  saveHomeworkQuestion,
  updateHomework,
} from "../actions";

// Writing one homework: text, files, quiz, then publish (S11).
export default page(async function EditHomework({ params }: PageProps<"/[lang]/panel/homework/[id]">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const { id } = await params;
  if (!uuidPattern.test(id)) notFound();

  const db = await userClient();
  const homework = must(
    await db
      .from("assignments")
      .select("*, assignment_files(*), assignment_questions(*), submissions(status)")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!homework) notFound();
  const files = await fileLinks(homework.assignment_files);
  const questions = homework.assignment_questions.toSorted((a, b) => a.position - b.position);
  const started = homework.submissions.some((row) => row.status !== "assigned");
  const h = t.panel.homework;

  return (
    <>
      <PageHead
        title={homework.title}
        back={{ href: `/${locale}/panel/classes/${homework.class_id}/homework`, label: t.panel.classesPage.tabs.homework }}
      >
        <Pill tone={homework.published_at ? "brand" : "warn"}>{homework.published_at ? h.published : h.draft}</Pill>
      </PageHead>

      <Section title={h.details}>
        <Form action={updateHomework} submit={{ label: t.ui.save, variant: "secondary" }}>
          <input type="hidden" name="id" value={id} />
          <HomeworkFields t={t} timezone={user.timezone} value={homework} />
        </Form>
      </Section>

      <Section title={t.ui.files}>
        <FileList
          files={files}
          action={(file) => (
            <Form action={removeHomeworkFile} saved={false} submit={{ label: t.ui.remove, variant: "danger" }}>
              <input type="hidden" name="id" value={file.id} />
            </Form>
          )}
        />
        <FileUpload
          target={id}
          locale={locale}
          accept={accept}
          prepare={prepareHomeworkFile}
          finish={finishHomeworkFile}
          t={{ choose: t.ui.chooseFiles, uploading: t.ui.uploading, hint: t.ui.fileHint }}
          messages={t.errors}
        />
      </Section>

      <Section title={h.questions}>
        {started && <p className="text-sm text-ink-muted">{t.errors.started}</p>}
        {questions.length === 0 && <Empty>{h.noQuestions}</Empty>}
        <ol className="flex flex-col divide-y divide-border">
          {questions.map((question, index) => (
            <li key={question.id} className="flex flex-col gap-2 py-3">
              <span className="text-sm text-ink-muted">
                {formatNumber(locale, index + 1)}. {t.ui.questionTypes[question.type]} ·{" "}
                {fill(t.ui.points, { count: formatNumber(locale, question.points) })}
              </span>
              <p dir="auto" className="whitespace-pre-wrap">
                {question.prompt}
              </p>
              {!started && (
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-brand">{t.ui.edit}</summary>
                  <div className="flex flex-col gap-2 pt-4">
                    <QuestionForm t={t} assignment={id} value={question} />
                    <Form action={deleteHomeworkQuestion} saved={false} submit={{ label: t.ui.delete, variant: "danger" }}>
                      <input type="hidden" name="assignment" value={id} />
                      <input type="hidden" name="id" value={question.id} />
                    </Form>
                  </div>
                </details>
              )}
            </li>
          ))}
        </ol>
        {!started && (
          <Disclosure title={h.addQuestion}>
            <QuestionForm t={t} assignment={id} />
          </Disclosure>
        )}
      </Section>

      {!homework.published_at && (
        <Section title={h.publish}>
          <p className="text-ink-muted">{h.publishNote}</p>
          <Form action={publishHomework} submit={h.publish} saved={false}>
            <input type="hidden" name="id" value={id} />
          </Form>
        </Section>
      )}

      <Form action={deleteHomework} saved={false} submit={{ label: t.ui.delete, variant: "danger", confirm: h.deleteConfirm }}>
        <input type="hidden" name="id" value={id} />
      </Form>
    </>
  );
});

function answerLines(question: Tables<"assignment_questions">): string {
  if (question.type === "mcq") return printChoices(question.options as string[], Number(question.correct_answer));
  return question.type === "short_text" ? (question.correct_answer as string[]).join("\n") : "";
}

function QuestionForm({ t, assignment, value }: { t: Dictionary; assignment: string; value?: Tables<"assignment_questions"> }) {
  const h = t.panel.homework;
  return (
    <Form
      action={saveHomeworkQuestion}
      submit={{ label: value ? t.ui.save : t.ui.add, variant: "secondary" }}
      resetOnSuccess={!value}
    >
      <input type="hidden" name="assignment" value={assignment} />
      {value && <input type="hidden" name="id" value={value.id} />}
      <div className={grid}>
        <Select
          label={h.type}
          name="type"
          defaultValue={value?.type}
          options={(["mcq", "short_text", "long_text"] as const).map((type) => ({ value: type, label: t.ui.questionTypes[type] }))}
        />
        <Field label={h.pointsLabel} name="points" inputMode="numeric" dir="ltr" required defaultValue={value?.points ?? 1} />
      </div>
      <Area label={h.prompt} name="prompt" rows={2} required defaultValue={value?.prompt} />
      <Area label={h.answerLines} name="answers" hint={h.answerHint} defaultValue={value && answerLines(value)} />
    </Form>
  );
}
