"use client";

import type { LucideIcon } from "lucide-react";

/**
 * Seven-segment readout. Unlit segments ("8"s) sit behind the value like a real
 * LCD, so the width never jumps as digits change.
 */
export function SevenSeg({
  value,
  digits,
  decimals = 0,
  className = "",
  label,
}: {
  value: number;
  digits: number;
  decimals?: number;
  className?: string;
  label?: string;
}) {
  const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
  const text = safe.toFixed(decimals);
  const intLen = decimals ? text.indexOf(".") : text.length;
  const pad = Math.max(0, digits - intLen);
  // DSEG renders "!" as an all-off blank digit, keeping alignment without a leading 0.
  const shown = "!".repeat(pad) + text;
  const ghost = "8".repeat(digits) + (decimals ? "." + "8".repeat(decimals) : "");
  return (
    <span className={`seg ${className}`} data-ghost={ghost} aria-label={label ?? text} role="img">
      <span aria-hidden>{shown}</span>
    </span>
  );
}

export type LampState = "green" | "red" | "off";

/** A dashboard tell-tale lamp with a plain label under it. */
export function TellTale({
  icon: Icon,
  label,
  state,
  stateLabel,
  size = "md",
}: {
  icon: LucideIcon;
  label: string;
  state: LampState;
  stateLabel: string;
  /** "sm": compact lamp with the label kept for screen readers only. */
  size?: "md" | "sm";
}) {
  if (size === "sm") {
    return (
      <span
        role="img"
        aria-label={`${label}: ${stateLabel}`}
        title={label}
        className="lamp grid size-[30px] place-items-center rounded-full border border-asphalt-line"
        data-lit={state}
      >
        <Icon aria-hidden className="size-4" strokeWidth={2} />
      </span>
    );
  }
  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <span
        className="lamp grid size-11 place-items-center rounded-full border border-asphalt-line"
        data-lit={state}
      >
        <Icon aria-hidden className="size-5" strokeWidth={2} />
      </span>
      <span className="text-[12px] leading-tight text-dash-dim">
        {label}
        <span className="sr-only">: {stateLabel}</span>
      </span>
    </div>
  );
}

/** Five signal bars; the tracker reports 0/25/50/75/100. */
export function SignalBars({ value, label }: { value: number | undefined; label: string }) {
  const lit = Math.round(((value ?? 0) / 100) * 5);
  return (
    <span className="inline-flex items-end gap-[3px]" role="img" aria-label={label}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={`w-[4px] rounded-[1px] ${i < lit ? "bg-lamp-green" : "bg-asphalt-line"}`}
          style={{ height: 5 + i * 3 }}
        />
      ))}
    </span>
  );
}
