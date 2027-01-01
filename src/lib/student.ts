import type { Locale } from "@/i18n/config";
import type { Db } from "@/lib/auth/supabase";
import type { Database, Json } from "@/lib/database.types";
import { must } from "@/lib/forms";

// What a student can read: the my_* database views, which only return their own rows.
// Generated types call every column of a view nullable; these say which ones really are.

type Enums = Database["public"]["Enums"];

export type MyHomework = {
  id: string;
  title: string;
  class_name: string;
  instructions: string;
  due_at: string | null;
  max_score: number;
  allow_late: boolean;
  allow_files: boolean;
  status: Enums["submission_status"];
  attempt: number;
  text_answer: string | null;
  submitted_at: string | null;
  is_late: boolean;
  score: number | null;
  feedback: string | null;
  graded_at: string | null;
};
export type MyQuestion = {
  id: string;
  type: Enums["question_type"];
  prompt: string;
  options: Json | null;
  points: number;
  answer: Json | null;
  // Filled in only after grading.
  correct_answer: Json | null;
  is_correct: boolean | null;
  points_awarded: number | null;
};
export type MyLesson = {
  id: string;
  class_id: string;
  class_name: string;
  starts_at: string;
  duration_min: number;
  status: Enums["lesson_status"];
  topic: string | null;
  attendance: Enums["attendance_status"] | null;
  student_package_id: string | null;
};
export type MyPackage = {
  id: string;
  title: Record<Locale, string>;
  lessons_total: number;
  lessons_used: number;
  starts_at: string;
  expires_at: string;
  status: Enums["package_status"];
};
export type MyClass = {
  id: string;
  name: string;
  format: Enums["class_format"];
  level: string | null;
  description: string | null;
  meeting_url: string | null;
};

export const myClasses = async (db: Db) => must(await db.from("my_classes").select("*").order("name")) as MyClass[];

export const myLessons = async (db: Db) => must(await db.from("my_lessons").select("*").order("starts_at")) as MyLesson[];

export const myPackages = async (db: Db) =>
  must(await db.from("my_packages").select("*").order("starts_at").order("created_at")) as unknown as MyPackage[];

export const myHomework = async (db: Db) =>
  must(await db.from("my_homework").select("*").order("due_at", { nullsFirst: false })) as MyHomework[];

export const isToDo = (row: MyHomework) => row.status !== "submitted" && row.status !== "graded";

// After the deadline without late work allowed (S13). Work the teacher asked for again stays open.
export const isClosed = (row: MyHomework) =>
  isToDo(row) && row.status !== "resubmit_requested" && !row.allow_late && isOverdue(row);

export const isOverdue = (row: MyHomework) => Boolean(row.due_at && new Date(row.due_at) < new Date());
