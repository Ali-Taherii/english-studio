import Link from "next/link";
import { HomeworkCard } from "@/components/HomeworkCard";
import { page } from "@/components/page";
import { Empty, Level, PageHead, Section, Stat } from "@/components/ui";
import { buttonStyle, grid, textLink } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { isClosed, isToDo, myClasses, myHomework, myLessons, myPackages } from "@/lib/student";
import { formatDateTime } from "@/lib/time";

const isLink = (url: string | null): url is string => Boolean(url && /^https?:\/\//i.test(url));

// Student's home (S9): next lesson, homework due, remaining lessons, classes.
export default page(async function Dashboard() {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "student");
  const d = t.dashboard;

  const db = await userClient();
  const [classes, lessons, homework, packages] = await Promise.all([myClasses(db), myLessons(db), myHomework(db), myPackages(db)]);

  // A lesson that is going on right now is still the next one.
  const now = new Date().getTime();
  const next = lessons.find(
    (lesson) => lesson.status === "scheduled" && new Date(lesson.starts_at).getTime() + lesson.duration_min * 60_000 > now,
  );
  const link = classes.find((item) => item.id === next?.class_id)?.meeting_url ?? null;
  const todo = homework.filter((item) => isToDo(item) && !isClosed(item));
  const active = packages.filter((item) => item.status === "active");
  const left = active.reduce((sum, item) => sum + item.lessons_total - item.lessons_used, 0);

  return (
    <>
      <PageHead title={fill(d.title, { name: user.fullName })} />

      <div className={grid}>
        <section className="flex flex-col items-start gap-2 rounded-md border border-border bg-surface-0 p-5">
          <h2 className="text-sm text-ink-muted">{d.nextLesson}</h2>
          {next ? (
            <>
              <strong className="text-xl">{formatDateTime(locale, next.starts_at, user.timezone)}</strong>
              <bdi>{next.class_name}</bdi>
              {isLink(link) && (
                <a href={link} target="_blank" rel="noreferrer" className={buttonStyle.primary}>
                  {d.joinLesson}
                </a>
              )}
            </>
          ) : (
            <p>{d.noNextLesson}</p>
          )}
        </section>
        <Stat label={d.lessonsLeft} value={formatNumber(locale, left)} href={`/${locale}/dashboard/package`} tone={left <= 2 ? "danger" : undefined} />
      </div>

      <Section
        title={d.homeworkDue}
        aside={
          <Link href={`/${locale}/dashboard/homework`} className={textLink}>
            {t.ui.all}
          </Link>
        }
      >
        {todo.length === 0 && <Empty>{d.noHomeworkDue}</Empty>}
        <div className="flex flex-col gap-3">
          {todo.slice(0, 4).map((item) => (
            <HomeworkCard key={item.id} item={item} locale={locale} timezone={user.timezone} t={t} />
          ))}
        </div>
      </Section>

      <Section title={d.classesTitle}>
        {classes.length === 0 && <Empty>{d.noClasses}</Empty>}
        <ul className="flex flex-col divide-y divide-border">
          {classes.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
              <strong dir="auto">{item.name}</strong>
              <span className="text-sm text-ink-muted">{d.format[item.format]}</span>
              <Level level={item.level} />
              {isLink(item.meeting_url) && (
                <a href={item.meeting_url} target="_blank" rel="noreferrer" className={`${textLink} ms-auto text-sm`}>
                  {d.joinLesson}
                </a>
              )}
              {item.description && (
                <p dir="auto" className="w-full whitespace-pre-wrap text-sm text-ink-muted">
                  {item.description}
                </p>
              )}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
});
