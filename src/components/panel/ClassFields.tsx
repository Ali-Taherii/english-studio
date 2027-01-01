import { Area, Field, LevelSelect, Select } from "@/components/ui";
import { grid } from "@/components/styles";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Tables } from "@/lib/database.types";

export function ClassFields({ t, value }: { t: Dictionary; value?: Tables<"classes"> }) {
  const c = t.panel.classesPage;
  return (
    <>
      <div className={grid}>
        <Field label={c.name} name="name" required maxLength={120} defaultValue={value?.name} />
        <Select
          label={t.ui.format}
          name="format"
          defaultValue={value?.format ?? "group"}
          options={(["group", "one_to_one"] as const).map((format) => ({ value: format, label: t.ui.formats[format] }))}
        />
        <LevelSelect label={t.ui.level} name="level" none={t.ui.none} defaultValue={value?.level ?? ""} />
        <Field label={c.meeting} name="meeting_url" type="url" dir="ltr" defaultValue={value?.meeting_url ?? ""} />
      </div>
      <Area label={c.description} name="description" rows={2} defaultValue={value?.description ?? ""} />
    </>
  );
}
