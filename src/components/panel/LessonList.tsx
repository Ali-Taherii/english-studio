import Link from "next/link";
import { Pill } from "@/components/ui";
import { textLink } from "@/components/styles";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { formatDateTime, formatTime } from "@/lib/time";

type Lesson = {
  id: string;
  starts_at: string;
  status: "scheduled" | "done" | "cancelled";
  topic: string | null;
  classes?: { name: string };
};
type Props = { lessons: Lesson[]; locale: Locale; timezone: string; t: Dictionary; timeOnly?: boolean };

export function LessonList({ lessons, locale, timezone, t, timeOnly }: Props) {
  const format = timeOnly ? formatTime : formatDateTime;
  const now = new Date().toISOString();
  return (
    <ul className="flex flex-col divide-y divide-border">
      {lessons.map((lesson) => (
        <li key={lesson.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
          <Link href={`/${locale}/panel/lessons/${lesson.id}`} className={textLink}>
            {format(locale, lesson.starts_at, timezone)}
          </Link>
          {lesson.classes && <bdi>{lesson.classes.name}</bdi>}
          {lesson.topic && (
            <span dir="auto" className="text-ink-muted">
              {lesson.topic}
            </span>
          )}
          {lesson.status !== "scheduled" && <Pill>{t.ui.lessonStatus[lesson.status]}</Pill>}
          {lesson.status === "scheduled" && lesson.starts_at < now && <Pill tone="warn">{t.panel.unmarked}</Pill>}
        </li>
      ))}
    </ul>
  );
}
