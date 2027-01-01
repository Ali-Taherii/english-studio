"use client";

import { useRef, useState } from "react";
import type { Upload } from "@/lib/homework-files";
import { buttonStyle } from "./styles";

type Result = { error?: string };
type Props = {
  target: string; // the assignment or submission the files belong to
  locale: string;
  accept: string;
  // Asks the server for a one-time upload link, then tells it the file has arrived.
  prepare: (locale: string, target: string, name: string, size: number) => Promise<Result & { upload?: Upload }>;
  finish: (locale: string, target: string, path: string, name: string) => Promise<Result>;
  t: { choose: string; uploading: string; hint: string };
  messages: Record<string, string>;
};

// The browser sends each file straight to storage: server actions only accept small requests.
export function FileUpload({ target, locale, accept, prepare, finish, t, messages }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function send(files: File[]) {
    setBusy(true);
    setError(undefined);
    try {
      for (const file of files) {
        const { upload, error } = await prepare(locale, target, file.name, file.size);
        if (!upload) throw new Error(error);
        // The type comes from the server: some browsers don't know .docx.
        const response = await fetch(upload.url, { method: "PUT", headers: { "Content-Type": upload.type }, body: file });
        if (!response.ok) throw new Error("generic");
        const done = await finish(locale, target, upload.path, file.name);
        if (done.error) throw new Error(done.error);
      }
    } catch (problem) {
      const code = problem instanceof Error ? problem.message : "generic";
      setError(messages[code] ?? messages.generic);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-ink-muted bg-surface-100 p-5">
      <span className="text-sm text-ink-muted">{t.hint}</span>
      <input
        ref={input}
        type="file"
        multiple
        accept={accept}
        hidden
        aria-label={t.choose}
        onChange={(event) => send([...(event.target.files ?? [])])}
      />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className={buttonStyle.secondary}>
        {busy ? t.uploading : t.choose}
      </button>
      {error && (
        <p role="alert" className="w-full text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
