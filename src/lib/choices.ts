import { UserError } from "@/lib/forms";

// Multiple-choice options as the teacher types them: one per line, the right one starting with *.

const lines = (text: string) =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

export function parseChoices(text: string): { options: string[]; correct: number } {
  const rows = lines(text);
  const starred = rows.flatMap((row, index) => (row.startsWith("*") ? [index] : []));
  const options = rows.map((row) => row.replace(/^\*\s*/, ""));
  if (options.length < 2 || options.length > 10 || starred.length !== 1 || options.some((option) => !option)) {
    throw new UserError("options");
  }
  return { options, correct: starred[0] };
}

export const printChoices = (options: string[], correct: number) =>
  options.map((option, index) => (index === correct ? `* ${option}` : option)).join("\n");

export function parseAccepted(text: string): string[] {
  const rows = lines(text);
  if (rows.length === 0) throw new UserError("answers");
  return rows;
}
