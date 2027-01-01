import { HomeworkCard } from "@/components/HomeworkCard";
import { page } from "@/components/page";
import { Empty, PageHead, Tabs } from "@/components/ui";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { isToDo, myHomework } from "@/lib/student";

const tabs = ["todo", "submitted", "graded"] as const;

// All homework, in three tabs (S12).
export default page(async function Homework({ searchParams }: PageProps<"/[lang]/dashboard/homework">) {
  const locale = await getLocale();
  const t = await getDictionary();
  const user = await requireUser(locale, "student");
  const wanted = (await searchParams).tab;
  const tab = tabs.find((value) => value === wanted) ?? "todo";
  const h = t.dashboard.homework;

  const all = await myHomework(await userClient());
  const groups = {
    todo: all.filter(isToDo),
    submitted: all.filter((item) => item.status === "submitted"),
    graded: all
      .filter((item) => item.status === "graded")
      .sort((a, b) => String(b.graded_at).localeCompare(String(a.graded_at))),
  };

  return (
    <>
      <PageHead title={h.title} />
      <Tabs
        label={h.title}
        items={tabs.map((key) => ({
          href: `/${locale}/dashboard/homework?tab=${key}`,
          label: `${h.tabs[key]} · ${formatNumber(locale, groups[key].length)}`,
          current: key === tab,
        }))}
      />
      {groups[tab].length === 0 && <Empty>{h.empty}</Empty>}
      <div className="flex max-w-3xl flex-col gap-3">
        {groups[tab].map((item) => (
          <HomeworkCard key={item.id} item={item} locale={locale} timezone={user.timezone} t={t} />
        ))}
      </div>
    </>
  );
});
