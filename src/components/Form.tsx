import { getDictionary, getLocale } from "@/i18n/dictionaries";
import { ActionForm, type FormAction, type Submit } from "./ActionForm";

type Props = {
  action: FormAction;
  submit: string | Submit | Submit[];
  saved?: boolean; // say "Saved" afterwards (on by default)
  resetOnSuccess?: boolean;
  className?: string;
  children?: React.ReactNode;
};

export async function Form({ submit, saved = true, className = "flex flex-col gap-4", ...rest }: Props) {
  const t = await getDictionary();
  const submits = (Array.isArray(submit) ? submit : [submit]).map((item) =>
    typeof item === "string" ? { label: item } : item,
  );
  return (
    <ActionForm
      {...rest}
      className={className}
      submits={submits}
      locale={await getLocale()}
      messages={t.errors}
      saved={saved ? t.ui.saved : undefined}
      working={t.auth.working}
      linkNote={t.ui.linkNote}
    />
  );
}
