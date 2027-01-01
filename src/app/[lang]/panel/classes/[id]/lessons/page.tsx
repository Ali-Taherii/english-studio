import { Form } from "@/components/Form";
import { ClassHead, loadClass } from "@/components/panel/ClassHead";
import { LessonList } from "@/components/panel/LessonList";
import { page } from "@/components/page";
import { Check, Disclosure, Empty, Field, Section } from "@/components/ui";
import { grid } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { must } from "@/lib/forms";
import { weekDays, weekdayName } from "@/lib/time";
import { scheduleLessons } from "../../actions";

export default page(async function ClassLessons({ params }: PageProps<"/[lang]/panel/classes/[id]/lessons">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "teacher");
  const db = await userClient();
  const value = await loadClass(db, (await params).id);
  const c = t.panel.classesPage;

  const lessons = must(
    await db.from("lessons").select("id, starts_at, status, topic").eq("class_id", value.id).order("starts_at"),
  );
  const now = new Date().toISOString();
  const upcoming = lessons.filter((lesson) => lesson.starts_at >= now);
  const past = lessons.filter((lesson) => lesson.starts_at < now).reverse();
  const list = { locale, t, timezone: user.timezone };

  return (
    <>
      <ClassHead value={value} tab="lessons" locale={locale} t={c} />
      <Disclosure title={c.schedule}>
        <Form action={scheduleLessons} submit={c.scheduleButton} resetOnSuccess>
          <input type="hidden" name="id" value={value.id} />
          <div className={grid}>
            <Field label={c.first} name="first" type="datetime-local" dir="ltr" required />
            <Field label={c.duration} name="duration" inputMode="numeric" dir="ltr" defaultValue="60" required />
            <Field label={c.weeks} name="weeks" inputMode="numeric" dir="ltr" defaultValue="1" required hint={c.weeksHint} />
          </div>
          <fieldset>
            <legend className="text-sm font-semibold">{c.days}</legend>
            <div className="flex flex-wrap gap-x-5">
              {weekDays[locale].map((day) => (
                <Check key={day} label={weekdayName(locale, day)} name="days" value={day} />
              ))}
            </div>
          </fieldset>
          <p className="text-sm text-ink-muted">{fill(c.timezoneNote, { timezone: user.timezone })}</p>
        </Form>
      </Disclosure>
      <Section title={c.upcoming}>
        {upcoming.length === 0 ? <Empty>{c.noLessons}</Empty> : <LessonList lessons={upcoming} {...list} />}
      </Section>
      <Section title={c.past}>
        {past.length === 0 ? <Empty>{c.noLessons}</Empty> : <LessonList lessons={past} {...list} />}
      </Section>
    </>
  );
});
