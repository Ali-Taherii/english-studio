import Link from "next/link";
import { LessonList } from "@/components/panel/LessonList";
import { page } from "@/components/page";
import { PageHead } from "@/components/ui";
import { buttonStyle } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { must } from "@/lib/forms";
import { addDays, formatDay, fromLocalInput, startOfWeek, toLocalDay } from "@/lib/time";

// One week of lessons, day by day, in the teacher's timezone (S19, L5).
export default page(async function Calendar({ searchParams }: PageProps<"/[lang]/panel/calendar">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const asked = String((await searchParams).week ?? "");
  const today = toLocalDay(new Date(), user.timezone);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(asked) && !Number.isNaN(Date.parse(asked));
  const start = startOfWeek(valid ? asked : today, locale);

  const db = await userClient();
  const lessons = must(
    await db
      .from("lessons")
      .select("id, starts_at, status, topic, classes(name)")
      .gte("starts_at", fromLocalInput(`${start}T00:00`, user.timezone)!.toISOString())
      .lt("starts_at", fromLocalInput(`${addDays(start, 7)}T00:00`, user.timezone)!.toISOString())
      .order("starts_at"),
  );
  const byDay = Map.groupBy(lessons, (lesson) => toLocalDay(lesson.starts_at, user.timezone));
  const c = t.panel.calendar;
  const week = (day: string) => `/${locale}/panel/calendar?week=${day}`;

  return (
    <>
      <PageHead title={c.title}>
        <nav aria-label={c.title} className="flex flex-wrap gap-2">
          <Link href={week(addDays(start, -7))} className={buttonStyle.secondary}>
            {c.previous}
          </Link>
          <Link href={`/${locale}/panel/calendar`} className={buttonStyle.secondary}>
            {c.today}
          </Link>
          <Link href={week(addDays(start, 7))} className={buttonStyle.secondary}>
            {c.next}
          </Link>
        </nav>
      </PageHead>
      <ol className="flex flex-col gap-3">
        {Array.from({ length: 7 }, (_, index) => addDays(start, index)).map((day) => (
          <li key={day} className={`rounded-md border bg-surface-0 px-5 py-3 ${day === today ? "border-brand" : "border-border"}`}>
            <h2 className="font-bold">{formatDay(locale, day)}</h2>
            {byDay.has(day) ? (
              <LessonList lessons={byDay.get(day)!} locale={locale} t={t} timezone={user.timezone} timeOnly />
            ) : (
              <p className="text-sm text-ink-muted">{c.free}</p>
            )}
          </li>
        ))}
      </ol>
    </>
  );
});
