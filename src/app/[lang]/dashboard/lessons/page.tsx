import { page } from "@/components/page";
import { Empty, PageHead, Pill, Section } from "@/components/ui";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { myLessons, type MyLesson } from "@/lib/student";
import { formatDateTime } from "@/lib/time";

// Lessons in the student's own timezone (S19).
export default page(async function Lessons() {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "student");
  const lessons = await myLessons(await userClient());
  const now = new Date().toISOString();
  const l = t.dashboard.lessons;

  const list = (rows: MyLesson[]) =>
    rows.length === 0 ? (
      <Empty>{l.empty}</Empty>
    ) : (
      <ul className="flex flex-col divide-y divide-border">
        {rows.map((lesson) => (
          <li key={lesson.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
            <strong className={lesson.status === "cancelled" ? "line-through" : ""}>
              {formatDateTime(locale, lesson.starts_at, user.timezone)}
            </strong>
            <bdi>{lesson.class_name}</bdi>
            {lesson.topic && (
              <span dir="auto" className="text-ink-muted">
                {lesson.topic}
              </span>
            )}
            {lesson.status === "cancelled" && <Pill tone="danger">{t.ui.lessonStatus.cancelled}</Pill>}
            {lesson.attendance && <Pill>{t.ui.attendance[lesson.attendance]}</Pill>}
          </li>
        ))}
      </ul>
    );

  return (
    <>
      <PageHead title={l.title} />
      <Section title={l.upcoming}>{list(lessons.filter((lesson) => lesson.starts_at >= now))}</Section>
      <Section title={l.past}>{list(lessons.filter((lesson) => lesson.starts_at < now).reverse())}</Section>
    </>
  );
});
