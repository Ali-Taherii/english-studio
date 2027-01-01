import Link from "next/link";
import type { ReactNode } from "react";
import { cefr } from "@/lib/forms";
import { card, control, label as labelStyle } from "./styles";

// Small building blocks of the teacher panel and the student dashboard.

export function PageHead({ title, lead, back, children }: {
  title: string;
  lead?: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-1">
        {back && (
          <Link href={back.href} className="text-sm font-semibold text-brand hover:underline">
            {back.label}
          </Link>
        )}
        <h1 className="font-display text-3xl font-semibold rtl:font-bold">
          <bdi>{title}</bdi>
        </h1>
        {lead && <p className="text-ink-muted">{lead}</p>}
      </div>
      {children}
    </div>
  );
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={card}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

const tones = {
  plain: "bg-surface-200 text-ink",
  brand: "bg-brand-tint text-brand",
  strong: "bg-brand text-surface-0",
  warn: "bg-highlight text-ink",
  danger: "bg-danger text-surface-0",
};
export type Tone = keyof typeof tones;

export const Pill = ({ tone = "plain", children }: { tone?: Tone; children: ReactNode }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-[13px] font-semibold ${tones[tone]}`}>
    {children}
  </span>
);

export const Level = ({ level }: { level: string | null }) =>
  level && (
    <Pill>
      <bdi className="font-sans">{level}</bdi>
    </Pill>
  );

export const Empty = ({ children }: { children: ReactNode }) => <p className="text-ink-muted">{children}</p>;

export const Stat = ({ label, value, href, tone }: { label: string; value: string; href?: string; tone?: "danger" }) => {
  const body = (
    <>
      <span className="text-sm text-ink-muted">{label}</span>
      <strong className={`text-3xl font-extrabold ${tone === "danger" ? "text-danger" : ""}`}>{value}</strong>
    </>
  );
  const style = "flex flex-col gap-1 rounded-md border border-border bg-surface-0 p-5";
  return href ? <Link href={href} className={`${style} hover:border-brand`}>{body}</Link> : <div className={style}>{body}</div>;
};

// A table that scrolls sideways in its own box on a phone.
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-collapse text-start text-sm [&_td]:px-3 [&_td]:py-3 [&_tbody_tr]:border-b [&_tbody_tr]:border-border">
        <thead>
          <tr className="bg-surface-200">
            {head.map((cell, index) => (
              <th key={index} scope="col" className="px-3 py-2.5 text-start font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function Tabs({ items, label }: { label: string; items: { href: string; label: string; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2 border-b border-border">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.current ? "page" : undefined}
          className={`px-3.5 py-2.5 text-[15px] font-semibold ${
            item.current ? "border-b-2 border-brand text-brand" : "text-ink-muted hover:text-ink"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

// ── Form fields ──────────────────────────────────────────────

type InputProps = React.ComponentProps<"input"> & { label: string; hint?: string };
export const Field = ({ label, hint, className, dir = "auto", ...input }: InputProps) => (
  <label className={`${labelStyle} ${className ?? ""}`}>
    {label}
    <input dir={dir} className={control} {...input} />
    {hint && <span className="text-sm font-normal text-ink-muted">{hint}</span>}
  </label>
);

type AreaProps = React.ComponentProps<"textarea"> & { label: string; hint?: string };
export const Area = ({ label, hint, className, dir = "auto", rows = 4, ...area }: AreaProps) => (
  <label className={`${labelStyle} ${className ?? ""}`}>
    {label}
    <textarea dir={dir} rows={rows} className={`${control} resize-y`} {...area} />
    {hint && <span className="text-sm font-normal text-ink-muted">{hint}</span>}
  </label>
);

type SelectProps = React.ComponentProps<"select"> & { label: string; options: { value: string; label: string }[]; none?: string };
export const Select = ({ label, options, none, className, ...select }: SelectProps) => (
  <label className={`${labelStyle} ${className ?? ""}`}>
    {label}
    <select className={control} {...select}>
      {none !== undefined && <option value="">{none}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

export const LevelSelect = (props: Omit<SelectProps, "options">) => (
  <Select {...props} options={cefr.map((level) => ({ value: level, label: level }))} />
);

export const Check = ({ label, ...input }: React.ComponentProps<"input"> & { label: string }) => (
  <label className="flex min-h-11 items-center gap-2.5 text-[15px]">
    <input type="checkbox" className="size-[18px] accent-brand" {...input} />
    {label}
  </label>
);

// A section that opens on click: "+ New class".
export const Disclosure = ({ title, children, open }: { title: string; children: ReactNode; open?: boolean }) => (
  <details open={open} className="rounded-md border border-border bg-surface-0 p-5">
    <summary className="cursor-pointer font-semibold text-brand">{title}</summary>
    <div className="pt-4">{children}</div>
  </details>
);
