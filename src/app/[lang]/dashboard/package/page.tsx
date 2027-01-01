import { page } from "@/components/page";
import { Empty, PageHead, Pill, Section } from "@/components/ui";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatDate, formatNumber } from "@/lib/format";
import { myLessons, myPackages } from "@/lib/student";
import { formatDateTime } from "@/lib/time";

// Lessons used and left, and where each one went (S21).
export default page(async function MyPackage() {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "student");
  const db = await userClient();
  const [packages, lessons] = await Promise.all([myPackages(db), myLessons(db)]);
  const used = lessons.filter((lesson) => lesson.student_package_id).reverse();
  const d = t.dashboard;
  const number = (value: number) => formatNumber(locale, value);

  return (
    <>
      <PageHead title={d.package.title} />
      {!packages.some((item) => item.status === "active") && <Empty>{packages.length ? d.noPackage : d.package.empty}</Empty>}
      {packages.toReversed().map((item) => (
        <Section
          key={item.id}
          title={item.title[locale]}
          aside={<Pill tone={item.status === "active" ? "brand" : "plain"}>{t.ui.packageStatus[item.status]}</Pill>}
        >
          <strong className="text-xl">
            {fill(d.leftOf, { left: number(item.lessons_total - item.lessons_used), total: number(item.lessons_total) })}
          </strong>
          <span aria-hidden className="h-2 max-w-md overflow-hidden rounded-full bg-surface-200">
            <span className="block h-full bg-brand" style={{ width: `${(item.lessons_used / item.lessons_total) * 100}%` }} />
          </span>
          <p className="text-ink-muted">
            {fill(d.validUntil, { date: formatDate(locale, item.expires_at, { timeZone: user.timezone }) })}
          </p>
        </Section>
      ))}
      <Section title={d.package.history}>
        {used.length === 0 && <Empty>{d.package.noHistory}</Empty>}
        <ul className="flex flex-col divide-y divide-border">
          {used.map((lesson) => (
            <li key={lesson.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
              <strong>{formatDateTime(locale, lesson.starts_at, user.timezone)}</strong>
              <bdi>{lesson.class_name}</bdi>
              {lesson.attendance && <Pill>{t.ui.attendance[lesson.attendance]}</Pill>}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
});
