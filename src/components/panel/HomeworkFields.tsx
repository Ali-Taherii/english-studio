import { Area, Check, Field } from "@/components/ui";
import { grid } from "@/components/styles";
import type { Dictionary } from "@/i18n/dictionaries";
import { fill } from "@/i18n/fill";
import type { Tables } from "@/lib/database.types";
import { toLocalInput } from "@/lib/time";

type Props = { t: Dictionary; timezone: string; value?: Tables<"assignments"> };

export function HomeworkFields({ t, timezone, value }: Props) {
  const h = t.panel.homework;
  return (
    <>
      <Field label={h.title} name="title" required maxLength={200} defaultValue={value?.title} />
      <Area label={h.instructions} name="instructions" required maxLength={10000} defaultValue={value?.instructions} />
      <div className={grid}>
        <Field
          label={h.due}
          name="due"
          type="datetime-local"
          dir="ltr"
          defaultValue={value?.due_at ? toLocalInput(value.due_at, timezone) : undefined}
          hint={fill(t.panel.classesPage.timezoneNote, { timezone })}
        />
        <Field label={h.maxScore} name="max_score" inputMode="numeric" dir="ltr" required defaultValue={value?.max_score ?? 100} />
      </div>
      <div className="flex flex-wrap gap-x-6">
        <Check label={h.allowLate} name="allow_late" defaultChecked={value?.allow_late ?? true} />
        <Check label={h.allowFiles} name="allow_files" defaultChecked={value?.allow_files ?? true} />
      </div>
    </>
  );
}
