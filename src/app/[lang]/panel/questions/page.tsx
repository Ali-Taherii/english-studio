import { Form } from "@/components/Form";
import { page } from "@/components/page";
import { Area, Check, Disclosure, Empty, Level, LevelSelect, PageHead, Pill, Select } from "@/components/ui";
import { buttonStyle, grid } from "@/components/styles";
import { getDictionary, getLocale, type Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import { requireUser } from "@/lib/auth/session";
import { userClient } from "@/lib/auth/supabase";
import type { Tables } from "@/lib/database.types";
import { printChoices } from "@/lib/choices";
import { formatNumber } from "@/lib/format";
import { cefr, must } from "@/lib/forms";
import { saveQuestion } from "../tests/actions";

const skills = ["grammar", "vocabulary", "reading"] as const;

// The question bank of the level test (S6).
export default page(async function Questions({ searchParams }: PageProps<"/[lang]/panel/questions">) {
  const locale = await getLocale();
  const t = await getDictionary();
  await requireUser(locale, "teacher");
  const wanted = await searchParams;
  const level = cefr.find((value) => value === wanted.level);
  const skill = skills.find((value) => value === wanted.skill);
  const q = t.panel.questions;

  const db = await userClient();
  const [all, stats] = await Promise.all([
    db.from("test_questions").select("*").order("level").order("skill").order("created_at").then(must),
    db.from("question_stats").select("*").then(must),
  ]);
  const shown = all.filter((row) => (!level || row.level === level) && (!skill || row.skill === skill));
  const byId = new Map(stats.map((row) => [row.question_id, row]));

  return (
    <>
      <PageHead
        title={q.title}
        lead={fill(q.lead, { active: formatNumber(locale, all.filter((row) => row.is_active).length) })}
        back={{ href: `/${locale}/panel/tests`, label: t.panel.tests.title }}
      />
      <Disclosure title={q.new}>
        <QuestionForm t={t} />
      </Disclosure>

      <form className="flex flex-wrap items-end gap-3">
        <LevelSelect label={t.ui.level} name="level" none={t.ui.all} defaultValue={level ?? ""} />
        <Select
          label={q.skill}
          name="skill"
          none={t.ui.all}
          defaultValue={skill ?? ""}
          options={skills.map((value) => ({ value, label: t.test.skills[value] }))}
        />
        <button type="submit" className={buttonStyle.secondary}>
          {q.filter}
        </button>
      </form>

      {shown.length === 0 && <Empty>{q.empty}</Empty>}
      <ul className="flex flex-col gap-3">
        {shown.map((row) => {
          const stat = byId.get(row.id);
          return (
            <li key={row.id} className="flex flex-col gap-2 rounded-md border border-border bg-surface-0 p-4">
              <span className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                <Level level={row.level} />
                {t.test.skills[row.skill]}
                {!row.is_active && <Pill tone="warn">{q.inactive}</Pill>}
                <span className="ms-auto">
                  {stat?.answers
                    ? fill(q.stats, {
                        percent: new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-GB", { style: "percent" }).format(
                          (stat.correct ?? 0) / stat.answers,
                        ),
                        count: formatNumber(locale, stat.answers),
                      })
                    : q.noStats}
                </span>
              </span>
              <p lang="en" dir="ltr" className="line-clamp-3 whitespace-pre-wrap">
                {row.prompt}
              </p>
              <details>
                <summary className="cursor-pointer text-sm font-semibold text-brand">{t.ui.edit}</summary>
                <div className="pt-4">
                  <QuestionForm t={t} value={row} />
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </>
  );
});

function QuestionForm({ t, value }: { t: Dictionary; value?: Tables<"test_questions"> }) {
  const q = t.panel.questions;
  return (
    <Form action={saveQuestion} submit={t.ui.save} resetOnSuccess={!value}>
      {value && <input type="hidden" name="id" value={value.id} />}
      <div className={grid}>
        <LevelSelect label={t.ui.level} name="level" defaultValue={value?.level} />
        <Select
          label={q.skill}
          name="skill"
          defaultValue={value?.skill}
          options={skills.map((skill) => ({ value: skill, label: t.test.skills[skill] }))}
        />
      </div>
      <Area label={q.prompt} name="prompt" dir="ltr" required defaultValue={value?.prompt} />
      <Area
        label={q.options}
        name="options"
        dir="ltr"
        required
        defaultValue={value && printChoices(value.options as string[], Number(value.correct_answer))}
        hint={value && q.changeNote}
      />
      <Check label={q.active} name="active" defaultChecked={value?.is_active ?? true} />
    </Form>
  );
}
