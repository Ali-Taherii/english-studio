import Link from "next/link";
import { Form } from "@/components/Form";
import { ClassFields } from "@/components/panel/ClassFields";
import { page } from "@/components/page";
import { Disclosure, Empty, Level, PageHead, Tabs } from "@/components/ui";
import { card } from "@/components/styles";
import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import { formatNumber } from "@/lib/format";
import { must } from "@/lib/forms";
import { createClass } from "./actions";

export default page(async function Classes({ searchParams }: PageProps<"/[lang]/panel/classes">) {
  const locale = await getLocale();
  const t = await getDictionary();
  await requireUser(locale, "teacher");
  const archived = (await searchParams).archived === "1";
  const c = t.panel.classesPage;

  const db = await userClient();
  const classes = must(
    await db.from("classes").select("*, class_members(left_at, profiles(full_name))").eq("is_archived", archived).order("name"),
  );

  return (
    <>
      <PageHead title={c.title} />
      <Disclosure title={c.new}>
        <Form action={createClass} submit={c.create} saved={false}>
          <ClassFields t={t} />
        </Form>
      </Disclosure>
      <Tabs
        label={t.ui.status}
        items={[
          { href: `/${locale}/panel/classes`, label: c.activeOnly, current: !archived },
          { href: `/${locale}/panel/classes?archived=1`, label: c.archivedOnly, current: archived },
        ]}
      />
      {classes.length === 0 && <Empty>{c.empty}</Empty>}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-4">
        {classes.map((item) => {
          const members = item.class_members.filter((member) => !member.left_at);
          return (
            <li key={item.id}>
              <Link href={`/${locale}/panel/classes/${item.id}`} className={`${card} h-full hover:border-brand`}>
                <span className="flex items-start justify-between gap-2">
                  <strong dir="auto" className="text-lg">
                    {item.name}
                  </strong>
                  <Level level={item.level} />
                </span>
                <span className="text-sm text-ink-muted">
                  {t.ui.formats[item.format]} · {fill(c.members, { count: formatNumber(locale, members.length) })}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
});
