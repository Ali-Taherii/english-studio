"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { hasLocale } from "@/i18n/config";
import { fill } from "@/i18n/fill";
import { loadDictionary } from "@/i18n/load";
import { teacherAction } from "@/lib/auth/action";
import { requireUser } from "@/lib/auth/session";
import { userClient, type Db } from "@/lib/auth/supabase";
import { parseAccepted, parseChoices } from "@/lib/choices";
import { formatNumber } from "@/lib/format";
import { failure, field, id, int, must, oneOf, required, UserError, uuidPattern } from "@/lib/forms";
import { createUpload, deleteFiles, fileExists, MAX_FILES } from "@/lib/homework-files";
import { classReaders, notify, notifyAll, toReader } from "@/lib/notify";
import { defaultTimezone, formatDateTime, fromLocalInput } from "@/lib/time";

// S11: setting homework. S14: grading it.

const homeworkFields = (form: FormData, timezone: string) => {
  const due = field(form, "due", 16);
  const due_at = due ? fromLocalInput(due, timezone) : null;
  if (due && !due_at) throw new UserError("date");
  return {
    title: required(form, "title", 200),
    instructions: required(form, "instructions", 10000),
    due_at: due_at?.toISOString() ?? null,
    max_score: int(form, "max_score", 1, 1000),
    allow_late: field(form, "allow_late") === "on",
    allow_files: field(form, "allow_files") === "on",
  };
};

export const createHomework = teacherAction(async ({ db, form, user, locale }) => {
  const created = must(
    await db
      .from("assignments")
      .insert({ class_id: id(form, "class"), ...homeworkFields(form, user.timezone) })
      .select("id")
      .single(),
  );
  redirect(`/${locale}/panel/homework/${created.id}`);
});

export const updateHomework = teacherAction(async ({ db, form, user }) => {
  must(await db.from("assignments").update(homeworkFields(form, user.timezone)).eq("id", id(form)));
});

// The database creates a row for every student of the class at the same moment.
export const publishHomework = teacherAction(async ({ db, form }) => {
  const draft = must(
    await db
      .from("assignments")
      .select("id, class_id, title, due_at, classes(name)")
      .eq("id", id(form))
      .is("published_at", null)
      .maybeSingle(),
  );
  if (!draft) throw new UserError("not_found");
  const people = await classReaders(draft.class_id);
  if (people.length === 0) throw new UserError("no_members");
  must(await db.from("assignments").update({ published_at: new Date().toISOString() }).eq("id", draft.id));

  after(async () => {
    const dictionaries = { fa: await loadDictionary("fa"), en: await loadDictionary("en") };
    await notifyAll(people, {
      notice: "homeworkAssigned",
      values: ({ locale, timezone }) => ({
        title: draft.title,
        class: draft.classes.name,
        due: draft.due_at
          ? fill(dictionaries[locale].dashboard.homework.due, {
              date: formatDateTime(locale, draft.due_at, timezone ?? defaultTimezone),
            })
          : "",
      }),
      path: "/dashboard/homework",
      ref: { table: "assignments", id: draft.id },
    });
  });
});

export const deleteHomework = teacherAction(async ({ db, form, locale }) => {
  const found = must(
    await db
      .from("assignments")
      .select("id, class_id, assignment_files(storage_path), submissions(submission_files(storage_path))")
      .eq("id", id(form))
      .single(),
  );
  must(await db.from("assignments").delete().eq("id", found.id));
  const files = [...found.assignment_files, ...found.submissions.flatMap((row) => row.submission_files)];
  await deleteFiles(files.map((file) => file.storage_path));
  redirect(`/${locale}/panel/classes/${found.class_id}/homework`);
});

// Questions are fixed once a student has started: changing them would change what their
// answers mean.
async function questionsOpen(db: Db, assignment: string) {
  const { count, error } = await db
    .from("submissions")
    .select("id", { count: "exact", head: true })
    .eq("assignment_id", assignment)
    .neq("status", "assigned");
  if (error) throw error;
  if (count) throw new UserError("started");
}

export const saveHomeworkQuestion = teacherAction(async ({ db, form }) => {
  const assignment_id = id(form, "assignment");
  await questionsOpen(db, assignment_id);

  const type = oneOf(form, "type", ["mcq", "short_text", "long_text"]);
  const answers = field(form, "answers", 4000);
  const choices = type === "mcq" ? parseChoices(answers) : null;
  const row = {
    type,
    prompt: required(form, "prompt", 4000),
    points: int(form, "points", 0, 100),
    options: choices?.options ?? null,
    correct_answer: choices ? choices.correct : type === "short_text" ? parseAccepted(answers) : null,
  };

  if (field(form, "id")) {
    must(await db.from("assignment_questions").update(row).eq("id", id(form)).eq("assignment_id", assignment_id));
    return;
  }
  const last = must(
    await db
      .from("assignment_questions")
      .select("position")
      .eq("assignment_id", assignment_id)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
  must(await db.from("assignment_questions").insert({ ...row, assignment_id, position: (last?.position ?? 0) + 1 }));
});

export const deleteHomeworkQuestion = teacherAction(async ({ db, form }) => {
  const assignment = id(form, "assignment");
  await questionsOpen(db, assignment);
  must(await db.from("assignment_questions").delete().eq("id", id(form)).eq("assignment_id", assignment));
});

export const removeHomeworkFile = teacherAction(async ({ db, form }) => {
  const file = must(await db.from("assignment_files").delete().eq("id", id(form)).select("storage_path").maybeSingle());
  if (file) await deleteFiles([file.storage_path]);
});

// Called by <FileUpload>, so these two answer with plain values instead of a form state.
async function openAssignment(locale: string, assignment: string) {
  await requireUser(hasLocale(locale) ? locale : "fa", "teacher");
  const db = await userClient();
  const found = uuidPattern.test(assignment)
    ? must(await db.from("assignments").select("id, assignment_files(id)").eq("id", assignment).maybeSingle())
    : null;
  if (!found) throw new UserError("not_found");
  if (found.assignment_files.length >= MAX_FILES) throw new UserError("too_many_files");
  return db;
}

export async function prepareHomeworkFile(locale: string, assignment: string, name: string, size: number) {
  try {
    await openAssignment(locale, assignment);
    return { upload: await createUpload(`assignments/${assignment}`, String(name), Number(size)) };
  } catch (error) {
    return failure(error);
  }
}

export async function finishHomeworkFile(locale: string, assignment: string, path: string, name: string) {
  try {
    const db = await openAssignment(locale, assignment);
    if (!path.startsWith(`assignments/${assignment}/`) || !(await fileExists(path))) throw new UserError("not_found");
    const file_name = String(name).slice(0, 200);
    must(await db.from("assignment_files").insert({ assignment_id: assignment, storage_path: path, file_name }));
  } catch (error) {
    return failure(error);
  }
  refresh();
  return {};
}

// S14: return with a score, or ask for it again. Both email the student.
export const gradeHomework = teacherAction(async ({ db, form, locale }) => {
  const submission = id(form);
  const resubmit = oneOf(form, "intent", ["return", "resubmit"]) === "resubmit";
  const points = Object.fromEntries(
    [...form.keys()]
      .filter((name) => name.startsWith("points:") && field(form, name))
      .map((name) => [name.slice(7), int(form, name, 0, 100)]),
  );
  const feedback = field(form, "feedback", 10000);
  must(
    await db.rpc("grade_submission", {
      p_submission: submission,
      // The database ignores the score when asking for a resubmission.
      p_score: resubmit ? 0 : int(form, "score", 0, 1000),
      p_feedback: feedback,
      p_points: points,
      p_resubmit: resubmit,
    }),
  );
  const row = must(
    await db
      .from("submissions")
      .select("score, assignments(title, max_score), profiles(id, full_name, email, locale, timezone, is_active)")
      .eq("id", submission)
      .single(),
  );

  after(async () => {
    if (!row.profiles.is_active) return;
    await notify({
      notice: resubmit ? "homeworkResubmit" : "homeworkGraded",
      to: toReader(row.profiles),
      values: (to) => ({
        title: row.assignments.title,
        score: formatNumber(to.locale, row.score ?? 0),
        max: formatNumber(to.locale, row.assignments.max_score),
      }),
      path: `/dashboard/homework/${submission}`,
      note: feedback,
      ref: { table: "submissions", id: submission },
    });
  });
  redirect(`/${locale}/panel/grading`);
});
