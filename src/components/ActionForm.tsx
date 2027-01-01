"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { ActionState } from "@/lib/forms";
import { buttonStyle, type Variant } from "./styles";

export type FormAction = (previous: ActionState, form: FormData) => Promise<ActionState>;
export type Submit = { label: string; value?: string; variant?: Variant; confirm?: string };

type Props = {
  action: FormAction;
  locale: string;
  submits: Submit[];
  messages: Record<string, string>; // the "errors" messages
  saved?: string;
  working: string;
  linkNote: string;
  resetOnSuccess?: boolean;
  className?: string;
  children?: ReactNode;
};

// The one form behind every panel and dashboard action. Use <Form> (the server component),
// which fills in the language and the messages.
export function ActionForm(props: Props) {
  const { action, locale, submits, messages, saved, working, linkNote, resetOnSuccess, className, children } = props;
  const [state, dispatch, isPending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnSuccess) form.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={form}
      className={className}
      // Submitted by hand rather than through action={…}: React empties a form after every
      // action, also after an error, and nobody wants to type their feedback twice.
      onSubmit={(event) => {
        event.preventDefault();
        const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        const question = button?.dataset.confirm;
        if (question && !window.confirm(question)) return;
        const data = new FormData(event.currentTarget, button);
        startTransition(() => dispatch(data));
      }}
    >
      <input type="hidden" name="locale" value={locale} />
      {children}
      <div className="flex flex-wrap items-center gap-3">
        {submits.map(({ label, value, variant = "primary", confirm }) => (
          <button
            key={label}
            type="submit"
            name={value ? "intent" : undefined}
            value={value}
            data-confirm={confirm}
            disabled={isPending}
            className={buttonStyle[variant]}
          >
            {isPending && submits.length === 1 ? working : label}
          </button>
        ))}
        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {messages[state.error] ?? messages.generic}
          </p>
        )}
        {state.ok && !state.link && saved && (
          <p role="status" className="text-sm font-semibold text-success">
            {state.unpaid ? messages.unpaid : saved}
          </p>
        )}
      </div>
      {state.link && (
        <div role="status" className="flex flex-col gap-2 rounded-md bg-brand-tint p-4 text-sm">
          <p>{linkNote}</p>
          <input readOnly dir="ltr" value={state.link} onFocus={(event) => event.target.select()} className="w-full rounded-sm border border-border bg-surface-0 px-3 py-2" />
        </div>
      )}
    </form>
  );
}
