import { unstable_rethrow } from "next/navigation";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";

// Reading form fields in server actions, and what an action answers.

export type ActionState = {
  ok?: boolean;
  // A key of the "errors" messages.
  error?: string;
  // A link to pass on by hand, shown once (an invite whose email could not be sent).
  link?: string;
  // How many students a saved lesson could not be charged to.
  unpaid?: number;
};

export const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const cefr = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type Cefr = (typeof cefr)[number];

// An error the person can do something about; anything else is shown as "generic" and logged.
export class UserError extends Error {}

export const field = (form: FormData, name: string, max = 200): string => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
};

export function required(form: FormData, name: string, max?: number): string {
  const value = field(form, name, max);
  if (!value) throw new UserError("required");
  return value;
}

export function id(form: FormData, name = "id"): string {
  const value = field(form, name, 40);
  if (!uuidPattern.test(value)) throw new UserError("not_found");
  return value;
}

// Whole numbers, also when typed with Persian or Arabic digits.
export function int(form: FormData, name: string, min: number, max: number): number {
  const text = latinDigits(field(form, name, 20)).replace(/[,٬\s]/g, "");
  const value = Number(text);
  if (!text || !Number.isInteger(value) || value < min || value > max) throw new UserError("number");
  return value;
}

export const latinDigits = (text: string) =>
  text.replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 0xf));

export function oneOf<const T extends string>(form: FormData, name: string, options: readonly T[]): T {
  const value = field(form, name, 60) as T;
  if (!options.includes(value)) throw new UserError("required");
  return value;
}

export const levelOrNull = (form: FormData, name = "level"): Cefr | null =>
  cefr.find((level) => level === field(form, name, 2)) ?? null;

export const localeOf = (form: FormData): Locale => {
  const value = field(form, "locale", 5);
  return hasLocale(value) ? value : defaultLocale;
};

// Unwraps a Supabase answer. Our database functions raise short codes (P0001) meant for people.
type Answer = { data: unknown; error: { code?: string; message: string } | null };
export function must<R extends Answer>(result: R): Extract<R, { error: null }>["data"] {
  if (result.error) {
    if (result.error.code === "P0001") throw new UserError(result.error.message);
    throw new Error(`Database: ${result.error.code ?? ""} ${result.error.message}`);
  }
  return result.data;
}

// For actions called from a script rather than a form: the error as a short code.
export function failure(error: unknown): { error: string } {
  unstable_rethrow(error); // redirect() works by throwing
  if (error instanceof UserError) return { error: error.message };
  console.error(error);
  return { error: "generic" };
}
