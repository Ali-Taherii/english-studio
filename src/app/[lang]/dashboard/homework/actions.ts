"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { hasLocale, type Locale } from "@/i18n/config";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { failure, must, UserError, uuidPattern } from "@/lib/forms";
import { createUpload, deleteFiles, fileExists, MAX_FILES } from "@/lib/homework-files";
import { isClosed, isToDo, type MyHomework } from "@/lib/student";

// S12, S13, S15. Every change goes through the database functions, which check again that the
// work is this student's own and still open.

export type Draft = { text: string; answers: Record<string, number | string> };
type Result = { error?: string };

async function student(locale: string) {
  const known: Locale = hasLocale(locale) ? locale : "fa";
  const user = await requireUser(known, "student");
  return { user, locale: known, db: await userClient() };
}

export async function saveHomework(locale: string, submission: string, draft: Draft): Promise<Result> {
  try {
    const { db } = await student(locale);
    must(await db.rpc("save_homework", { p_submission: submission, p_text: draft.text, p_answers: draft.answers }));
    return {};
  } catch (error) {
    return failure(error);
  }
}

export async function submitHomework(locale: string, submission: string, draft: Draft): Promise<Result> {
  try {
    const { db } = await student(locale);
    must(await db.rpc("save_homework", { p_submission: submission, p_text: draft.text, p_answers: draft.answers }));
    must(await db.rpc("submit_homework", { p_submission: submission }));
  } catch (error) {
    return failure(error);
  }
  redirect(`/${hasLocale(locale) ? locale : "fa"}/dashboard/homework?tab=submitted`);
}

export async function prepareWorkFile(locale: string, submission: string, name: string, size: number) {
  try {
    const { db, user } = await student(locale);
    if (!uuidPattern.test(submission)) throw new UserError("not_found");
    const work = must(await db.from("my_homework").select("*").eq("id", submission).maybeSingle()) as MyHomework | null;
    if (!work) throw new UserError("not_found");
    if (!isToDo(work)) throw new UserError("locked");
    if (isClosed(work)) throw new UserError("closed");
    if (!work.allow_files) throw new UserError("no_files");

    const attempt = work.attempt + (work.status === "resubmit_requested" ? 1 : 0);
    const files = must(await db.from("my_submission_files").select("id").eq("submission_id", submission).eq("attempt", attempt));
    if (files.length >= MAX_FILES) throw new UserError("too_many_files");
    return { upload: await createUpload(`submissions/${user.id}/${submission}`, String(name), Number(size)) };
  } catch (error) {
    return failure(error);
  }
}

export async function finishWorkFile(locale: string, submission: string, path: string, name: string): Promise<Result> {
  try {
    const { db, user } = await student(locale);
    if (!path.startsWith(`submissions/${user.id}/${submission}/`) || !(await fileExists(path))) throw new UserError("not_found");
    const { error } = await db.rpc("add_submission_file", { p_submission: submission, p_path: path, p_name: String(name) });
    if (error) {
      await deleteFiles([path]);
      must({ data: null, error });
    }
  } catch (error) {
    return failure(error);
  }
  refresh();
  return {};
}

export async function removeWorkFile(locale: string, file: string): Promise<Result> {
  try {
    const { db } = await student(locale);
    await deleteFiles([must(await db.rpc("remove_submission_file", { p_file: file }))]);
  } catch (error) {
    return failure(error);
  }
  refresh();
  return {};
}
