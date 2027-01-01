"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { teacherAction } from "@/lib/auth/action";
import { field, id, int, must, oneOf, required, UserError } from "@/lib/forms";
import { currencies, minorDigits } from "@/lib/currency";

const lines = (text: string) => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

// L4: everything a visitor reads is written in both languages.
export const savePackage = teacherAction(async ({ db, form, locale }) => {
  const slug = field(form, "slug", 60).toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new UserError("slug");
  const fa = lines(field(form, "features_fa", 4000));
  const en = lines(field(form, "features_en", 4000));
  if (fa.length !== en.length) throw new UserError("features");
  const currency = oneOf(form, "currency", currencies);

  const row = {
    slug,
    title: { fa: required(form, "title_fa"), en: required(form, "title_en") },
    description: { fa: required(form, "description_fa", 500), en: required(form, "description_en", 500) },
    features: fa.map((text, index) => ({ fa: text, en: en[index] })),
    format: oneOf(form, "format", ["group", "one_to_one"]),
    lesson_count: int(form, "lessons", 1, 500),
    lesson_minutes: int(form, "minutes", 10, 480),
    valid_days: int(form, "days", 1, 1000),
    price_amount: int(form, "price", 0, Math.floor(2_000_000_000 / 10 ** minorDigits(currency))) * 10 ** minorDigits(currency),
    currency,
    sort_order: int(form, "order", 0, 1000),
    is_popular: field(form, "popular") === "on",
    is_published: field(form, "published") === "on",
  };
  const existing = field(form, "id") ? id(form) : null;
  const result = existing
    ? await db.from("packages").update(row).eq("id", existing)
    : await db.from("packages").insert(row);
  if (result.error?.code === "23505") throw new UserError("slug");
  must(result);
  updateTag("packages");
  if (!existing) redirect(`/${locale}/panel/packages`);
});
