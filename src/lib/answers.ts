import type { Json } from "@/lib/database.types";

// A quiz answer as text: the chosen option, or what was typed. Empty string if there is none.
export function answerText(type: string, options: Json | null, answer: Json | null | undefined): string {
  if (answer === null || answer === undefined) return "";
  if (type === "mcq") return Array.isArray(options) ? String(options[Number(answer)] ?? "") : "";
  return String(answer);
}

export function correctText(type: string, options: Json | null, correct: Json | null | undefined): string {
  if (type === "short_text") return Array.isArray(correct) ? correct.join(" / ") : "";
  return type === "mcq" ? answerText(type, options, correct) : "";
}
