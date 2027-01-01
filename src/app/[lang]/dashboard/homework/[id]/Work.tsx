"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { FileUpload } from "@/components/FileUpload";
import { buttonStyle, card, control, label } from "@/components/styles";
import type { Dictionary } from "@/i18n/load";
import type { FileLink } from "@/lib/homework-files";
import { finishWorkFile, prepareWorkFile, removeWorkFile, saveHomework, submitHomework, type Draft } from "../actions";

type Question = { id: string; type: "mcq" | "short_text" | "long_text"; prompt: string; options: string[]; heading: string };
type Props = {
  submission: string;
  locale: string;
  questions: Question[];
  initial: Draft;
  files: FileLink[];
  accept: string | null; // null: this homework takes no files
  t: Dictionary["dashboard"]["homework"];
  ui: Dictionary["ui"];
  messages: Record<string, string>;
};

// The homework while it can still be changed (S12): saves itself a moment after every change.
export function Work({ submission, locale, questions, initial, files, accept, t, ui, messages }: Props) {
  const [draft, setDraft] = useState(initial);
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string>();
  const [isPending, startTransition] = useTransition();
  const unsaved = useRef<Draft | null>(null);
  // Saves run one after the other, so an older one can never land on top of a newer one.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const show = (code?: string) => setError(code && (messages[code] ?? messages.generic));

  function save() {
    queue.current = queue.current.then(async () => {
      const next = unsaved.current;
      if (!next) return;
      unsaved.current = null;
      setState("saving");
      const result = await saveHomework(locale, submission, next).catch(() => ({ error: "generic" }));
      if (result.error) {
        // Keep it, so the next change (or submitting) tries again.
        unsaved.current ??= next;
        setState("idle");
      } else if (!unsaved.current) setState("saved");
      show(result.error);
    });
    return queue.current;
  }

  useEffect(() => {
    if (!unsaved.current) return;
    const timer = setTimeout(save, 1200);
    return () => clearTimeout(timer);
  });

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (unsaved.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  function change(next: Draft) {
    unsaved.current = next;
    setDraft(next);
  }
  const answer = (id: string, value: number | string) => change({ ...draft, answers: { ...draft.answers, [id]: value } });

  function submit() {
    if (!window.confirm(t.submitConfirm)) return;
    startTransition(async () => {
      await queue.current;
      unsaved.current = null;
      const result = await submitHomework(locale, submission, draft);
      // On success the page has moved on.
      if (result?.error) show(result.error);
    });
  }

  return (
    <div className={`${card} gap-6`}>
      {questions.map((question) => (
        <fieldset key={question.id} className="flex flex-col gap-2 rounded-md border border-border px-5 py-4">
          <legend className="px-1.5 text-sm font-semibold">{question.heading}</legend>
          <p dir="auto" className="whitespace-pre-wrap">
            {question.prompt}
          </p>
          {question.type === "mcq" ? (
            question.options.map((option, index) => (
              <label key={index} dir="auto" className="flex min-h-11 items-center gap-2.5">
                <input
                  type="radio"
                  name={question.id}
                  checked={draft.answers[question.id] === index}
                  onChange={() => answer(question.id, index)}
                  className="size-[18px] accent-brand"
                />
                {option}
              </label>
            ))
          ) : question.type === "short_text" ? (
            <input
              dir="auto"
              aria-label={t.yourAnswer}
              maxLength={500}
              value={draft.answers[question.id] ?? ""}
              onChange={(event) => answer(question.id, event.target.value)}
              className={control}
            />
          ) : (
            <textarea
              dir="auto"
              rows={4}
              aria-label={t.yourAnswer}
              maxLength={10000}
              value={draft.answers[question.id] ?? ""}
              onChange={(event) => answer(question.id, event.target.value)}
              className={`${control} resize-y`}
            />
          )}
        </fieldset>
      ))}

      <label className={label}>
        {t.yourWriting}
        <textarea
          dir="auto"
          rows={7}
          maxLength={20000}
          value={draft.text}
          onChange={(event) => change({ ...draft, text: event.target.value })}
          className={`${control} resize-y`}
        />
      </label>

      {accept !== null && (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-wrap gap-2">
            {files.map((file) => (
              <li key={file.id} className="flex items-center gap-3 rounded-sm border border-border px-3 py-2 text-sm">
                <a href={file.url ?? undefined} className="font-semibold text-brand hover:underline">
                  <bdi>{file.name}</bdi>
                </a>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => startTransition(async () => show((await removeWorkFile(locale, file.id)).error))}
                  className="text-danger underline"
                >
                  {ui.remove}
                </button>
              </li>
            ))}
          </ul>
          <FileUpload
            target={submission}
            locale={locale}
            accept={accept}
            prepare={prepareWorkFile}
            finish={finishWorkFile}
            t={{ choose: ui.chooseFiles, uploading: ui.uploading, hint: ui.fileHint }}
            messages={messages}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-ink-muted">
          {state === "saving" ? t.saving : state === "saved" ? t.savedNow : t.autosave}
        </p>
        <button type="button" onClick={submit} disabled={isPending} className={buttonStyle.primary}>
          {t.submit}
        </button>
      </div>
    </div>
  );
}
