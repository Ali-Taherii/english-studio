import { savePackage } from "@/app/[lang]/panel/packages/actions";
import { Form } from "@/components/Form";
import { Area, Check, Field, Select } from "@/components/ui";
import { grid } from "@/components/styles";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Tables } from "@/lib/database.types";
import { currencies, minorDigits } from "@/lib/currency";

type Text = { fa: string; en: string };

export function PackageForm({ t, value }: { t: Dictionary; value?: Tables<"packages"> }) {
  const p = t.panel.packagesPage;
  const title = value?.title as Text | undefined;
  const description = value?.description as Text | undefined;
  const features = (value?.features ?? []) as Text[];
  const fa = { lang: "fa", dir: "rtl" };
  const en = { lang: "en", dir: "ltr" };
  const pair = "grid gap-4 md:grid-cols-2";

  return (
    <Form action={savePackage} submit={t.ui.save}>
      {value && <input type="hidden" name="id" value={value.id} />}
      <div className={pair}>
        <Field label={p.titleFa} name="title_fa" required defaultValue={title?.fa} {...fa} />
        <Field label={p.titleEn} name="title_en" required defaultValue={title?.en} {...en} />
        <Field label={p.descriptionFa} name="description_fa" required defaultValue={description?.fa} {...fa} />
        <Field label={p.descriptionEn} name="description_en" required defaultValue={description?.en} {...en} />
        <Area label={p.featuresFa} name="features_fa" defaultValue={features.map((item) => item.fa).join("\n")} {...fa} />
        <Area label={p.featuresEn} name="features_en" defaultValue={features.map((item) => item.en).join("\n")} {...en} />
      </div>
      <div className={grid}>
        <Select
          label={t.ui.format}
          name="format"
          defaultValue={value?.format}
          options={(["group", "one_to_one"] as const).map((format) => ({ value: format, label: t.ui.formats[format] }))}
        />
        <Field label={p.lessons} name="lessons" inputMode="numeric" dir="ltr" required defaultValue={value?.lesson_count ?? 8} />
        <Field label={p.minutes} name="minutes" inputMode="numeric" dir="ltr" required defaultValue={value?.lesson_minutes ?? 60} />
        <Field label={p.days} name="days" inputMode="numeric" dir="ltr" required defaultValue={value?.valid_days ?? 90} />
        <Field
          label={p.price}
          name="price"
          inputMode="numeric"
          dir="ltr"
          required
          defaultValue={value ? Math.round(value.price_amount / 10 ** minorDigits(value.currency)) : 0}
        />
        <Select
          label={p.currency}
          name="currency"
          dir="ltr"
          defaultValue={value?.currency.trim() ?? "IRR"}
          options={currencies.map((currency) => ({ value: currency, label: currency }))}
        />
        <Field label={p.slug} name="slug" dir="ltr" required defaultValue={value?.slug} />
        <Field label={p.order} name="order" inputMode="numeric" dir="ltr" required defaultValue={value?.sort_order ?? 0} />
      </div>
      <div className="flex flex-wrap gap-x-6">
        <Check label={p.publish} name="published" defaultChecked={value?.is_published} />
        <Check label={p.popular} name="popular" defaultChecked={value?.is_popular} />
      </div>
    </Form>
  );
}
