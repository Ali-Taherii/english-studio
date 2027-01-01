"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export type NavItem = { href: string; label: string; count?: string };

// Side menu of the panel (dark) and the dashboard (light). On a phone it becomes a wrapped row.
export function SideNav({ items, label, dark, children }: { items: NavItem[]; label: string; dark?: boolean; children?: ReactNode }) {
  const pathname = usePathname();
  const [home] = items;

  return (
    <aside
      className={`flex flex-col gap-6 self-stretch p-4 md:w-60 md:shrink-0 md:py-6 ${
        dark ? "bg-brand text-surface-0" : "border-b border-border bg-surface-0 md:border-b-0 md:border-e"
      }`}
    >
      <nav aria-label={label} className="flex flex-wrap gap-1 font-semibold md:flex-col">
        {items.map((item) => {
          const current = item === home ? pathname === item.href : pathname.startsWith(item.href);
          const look = current
            ? dark
              ? "bg-surface-100 text-ink"
              : "bg-brand-tint text-brand"
            : dark
              ? "hover:bg-surface-0/10"
              : "hover:bg-surface-200";
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`flex items-center justify-between gap-2 rounded-sm px-3 py-2.5 text-[15px] ${look}`}
            >
              {item.label}
              {item.count && <span className="rounded-full bg-highlight px-2 text-[13px] text-ink">{item.count}</span>}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto flex flex-col items-start gap-4">{children}</div>
    </aside>
  );
}
