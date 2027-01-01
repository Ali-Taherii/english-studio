import { LineChart } from "@/components/LineChart";
import { Empty, Level, Stat, Table } from "@/components/ui";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { formatDate, formatNumber } from "@/lib/format";

type Props = {
  scores: { title: string; score: number; max: number; date: string }[];
  attendance: ("present" | "absent" | "excused")[];
  levels: { level: string | null; created_at: string | null }[];
  timezone: string;
};

// How a student is doing (S25): on the student's own page and on their page in the panel.
export async function Progress({ scores, attendance, levels, timezone }: Props) {
  const locale = await getLocale();
  const t = await getDictionary();
  const p = t.progress;
  const percent = (value: number) =>
    new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-GB", { style: "percent" }).format(value);
  const day = (date: string) => formatDate(locale, date, { dateStyle: undefined, day: "numeric", month: "short", timeZone: timezone });

  const sorted = scores.toSorted((a, b) => a.date.localeCompare(b.date));
  const average = scores.reduce((sum, item) => sum + item.score / (item.max || 1), 0) / (scores.length || 1);
  // An excused lesson says nothing about attendance either way.
  const counted = attendance.filter((status) => status !== "excused");
  const present = counted.filter((status) => status === "present").length;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-4">
        <Stat label={p.average} value={scores.length ? percent(average) : "–"} />
        <Stat label={p.attendance} value={counted.length ? percent(present / counted.length) : "–"} />
      </div>

      <h3 className="font-bold">{p.scores}</h3>
      {sorted.length === 0 ? (
        <Empty>{p.noScores}</Empty>
      ) : (
        <>
          <LineChart
            title={p.scores}
            rtl={locale === "fa"}
            max={1}
            ticks={[0, 0.5, 1].map((value) => ({ value, text: percent(value) }))}
            points={sorted.slice(-20).map((item) => ({
              label: day(item.date),
              detail: item.title,
              value: item.score / (item.max || 1),
              text: percent(item.score / (item.max || 1)),
            }))}
          />
          <details>
            <summary className="cursor-pointer text-sm font-semibold text-brand">{t.ui.all}</summary>
            <Table head={[p.homework, t.ui.date, p.score]}>
              {sorted.toReversed().map((item, index) => (
                <tr key={index}>
                  <td>
                    <bdi>{item.title}</bdi>
                  </td>
                  <td>{day(item.date)}</td>
                  <td>
                    {formatNumber(locale, item.score)} / {formatNumber(locale, item.max)}
                  </td>
                </tr>
              ))}
            </Table>
          </details>
        </>
      )}

      <h3 className="font-bold">{p.levels}</h3>
      {levels.length === 0 ? (
        <Empty>{p.noLevels}</Empty>
      ) : (
        <ol className="flex flex-wrap gap-x-6 gap-y-2">
          {levels.map((item, index) => (
            <li key={index} className="flex items-center gap-2">
              <Level level={item.level} />
              <span className="text-sm text-ink-muted">{item.created_at && formatDate(locale, item.created_at, { timeZone: timezone })}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
