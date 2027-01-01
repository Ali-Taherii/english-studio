import { notFound } from "next/navigation";
import { Level, PageHead, Tabs } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Db } from "@/lib/auth/supabase";
import { must, uuidPattern } from "@/lib/forms";

// Title and tabs shared by the three pages of a class.
export async function loadClass(db: Db, id: string) {
  if (!uuidPattern.test(id)) notFound();
  const found = must(
    await db
      .from("classes")
      .select("*, class_members(student_id, left_at, profiles(id, full_name, level, is_active))")
      .eq("id", id)
      .maybeSingle(),
  );
  if (!found) notFound();
  return { ...found, members: found.class_members.filter((member) => !member.left_at).map((member) => member.profiles) };
}

type Props = {
  value: Awaited<ReturnType<typeof loadClass>>;
  tab: "details" | "lessons" | "homework";
  locale: Locale;
  t: Dictionary["panel"]["classesPage"];
};

export function ClassHead({ value, tab, locale, t }: Props) {
  const base = `/${locale}/panel/classes/${value.id}`;
  return (
    <>
      <PageHead title={value.name} back={{ href: `/${locale}/panel/classes`, label: t.title }}>
        <Level level={value.level} />
      </PageHead>
      <Tabs
        label={value.name}
        items={(["details", "lessons", "homework"] as const).map((key) => ({
          href: key === "details" ? base : `${base}/${key}`,
          label: t.tabs[key],
          current: key === tab,
        }))}
      />
    </>
  );
}
