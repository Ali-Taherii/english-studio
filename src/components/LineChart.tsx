"use client";

import { useState } from "react";

export type Point = { label: string; detail: string; value: number; text: string };
type Props = { points: Point[]; ticks: { value: number; text: string }[]; max: number; title: string; rtl: boolean };

const W = 640;
const H = 220;
const pad = { top: 24, bottom: 28, axis: 48, end: 24 };

// One line over time, in the brand colour. Time runs in reading direction, so the newest point
// is on the left in Persian. Hover, tap or focus a point to read it.
export function LineChart({ points, ticks, max, title, rtl }: Props) {
  const [active, setActive] = useState<number | null>(null);
  const span = W - pad.axis - pad.end;
  const along = (index: number) => pad.axis + (points.length === 1 ? span / 2 : (index / (points.length - 1)) * span);
  const x = (index: number) => (rtl ? W - along(index) : along(index));
  const y = (value: number) => pad.top + (1 - value / max) * (H - pad.top - pad.bottom);
  const axis = rtl ? W - pad.axis + 8 : pad.axis - 8;
  const last = points.length - 1;
  const shown = active ?? last;
  const slot = points.length === 1 ? span : span / last;

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm" aria-live="polite">
        <strong>{points[shown].text}</strong>{" "}
        <span className="text-ink-muted">
          <bdi>{points[shown].detail}</bdi> · {points[shown].label}
        </span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label={title} className="w-full max-w-2xl" direction="ltr">
        {ticks.map((tick) => (
          <g key={tick.value}>
            <line x1={rtl ? pad.end : pad.axis} x2={rtl ? W - pad.axis : W - pad.end} y1={y(tick.value)} y2={y(tick.value)} className="stroke-border" strokeWidth="1" />
            <text x={axis} y={y(tick.value) + 4} textAnchor={rtl ? "start" : "end"} className="fill-ink-muted text-[12px]">
              {tick.text}
            </text>
          </g>
        ))}
        {active !== null && <line x1={x(active)} x2={x(active)} y1={pad.top} y2={H - pad.bottom} className="stroke-ink-muted" strokeWidth="1" />}
        <polyline
          points={points.map((point, index) => `${x(index)},${y(point.value)}`).join(" ")}
          fill="none"
          className="stroke-brand"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((point, index) => (
          <circle key={index} cx={x(index)} cy={y(point.value)} r={index === shown ? 6 : 4} className="fill-brand stroke-surface-0" strokeWidth="2" />
        ))}
        {[0, ...(last > 0 ? [last] : [])].map((index) => (
          <text key={index} x={x(index)} y={H - 6} textAnchor="middle" className="fill-ink-muted text-[12px]">
            {points[index].label}
          </text>
        ))}
        {points.map((point, index) => (
          <rect
            key={index}
            x={x(index) - slot / 2}
            y={0}
            width={slot}
            height={H}
            fill="transparent"
            tabIndex={0}
            role="img"
            aria-label={`${point.label}: ${point.detail}, ${point.text}`}
            onPointerEnter={() => setActive(index)}
            onPointerLeave={() => setActive(null)}
            onFocus={() => setActive(index)}
            onBlur={() => setActive(null)}
          />
        ))}
      </svg>
    </figure>
  );
}
