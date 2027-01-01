// Shared looks for the teacher panel and the student dashboard.

export type Variant = "primary" | "secondary" | "link" | "danger";

const button = "rounded-md px-5 py-2.5 text-[15px] disabled:opacity-60";
export const buttonStyle: Record<Variant, string> = {
  primary: `${button} bg-accent font-bold text-surface-0`,
  secondary: `${button} border border-border bg-surface-0 font-semibold text-brand`,
  link: "py-2 text-sm font-semibold text-brand underline disabled:opacity-60",
  danger: "py-2 text-sm font-semibold text-danger underline disabled:opacity-60",
};

export const card = "flex flex-col gap-4 rounded-md border border-border bg-surface-0 p-5";
export const label = "flex flex-col gap-1.5 text-sm font-semibold";
export const control = "w-full rounded-sm border border-border bg-surface-0 px-3 py-2.5 font-normal text-base";
export const grid = "grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-4";
export const textLink = "font-semibold text-brand hover:underline";
