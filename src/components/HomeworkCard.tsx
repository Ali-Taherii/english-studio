import Link from "next/link";
import { Pill } from "@/components/ui";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { formatNumber } from "@/lib/format";
import { isClosed, isOverdue, isToDo, type MyHomework } from "@/lib/student";
import { formatDateTime } from "@/lib/time";

const DAY = 24 * 60 * 60 * 1000;

// One homework in a list: title, and the one thing that matters about it now.
export function HomeworkCard({ item, locale, timezone, t }: { item: MyHomework; locale: Locale; timezone: string; t: Dictionary }) {
  const h = t.dashboard.homework;
  const due = item.due_at && formatDateTime(locale, item.due_at, timezone);
  const late = isOverdue(item);
  const soon = item.due_at && new Date(item.due_at).getTime() - new Date().getTime() < 2 * DAY;

  return (
    <Link
      href={`/${locale}/dashboard/homework/${item.id}`}
      className="flex flex-col gap-2 rounded-md border border-border bg-surface-0 p-4 hover:border-brand"
    >
      <strong dir="auto">{item.title}</strong>
      <span className="flex flex-wrap items-center gap-2 text-[13px] text-ink-muted">
        {item.status === "resubmit_requested" && <Pill tone="strong">{t.ui.homeworkStatus.resubmit_requested}</Pill>}
        {isToDo(item) && due && (
          <Pill tone={late ? "danger" : soon ? "warn" : "plain"}>{fill(late ? h.overdue : h.due, { date: due })}</Pill>
        )}
        {isToDo(item) && late && <span>{isClosed(item) ? h.closed : h.lateOk}</span>}
        {item.status === "graded" && item.score !== null && (
          <Pill tone="brand">
            {fill(h.score, { score: formatNumber(locale, item.score), max: formatNumber(locale, item.max_score) })}
          </Pill>
        )}
        {!isToDo(item) && item.is_late && <Pill tone="warn">{t.ui.late}</Pill>}
        <bdi>{item.class_name}</bdi>
      </span>
    </Link>
  );
}
