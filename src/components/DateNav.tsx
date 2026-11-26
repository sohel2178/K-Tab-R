"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n";
import { shiftDateKey, todayKey } from "@/lib/time";

/** Previous / next day stepper around a native date input. */
export function DateNav({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  const today = todayKey();
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onChange(shiftDateKey(value, -1))}
        aria-label={t("common.previousDay")}
        className="grid size-10 place-items-center rounded-md hover:bg-concrete"
      >
        <ChevronLeft className="size-5" />
      </button>
      <input
        type="date"
        aria-label={t("common.date")}
        value={value}
        max={today}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="h-10 rounded-md border border-line bg-paper px-2"
      />
      <button
        type="button"
        onClick={() => onChange(shiftDateKey(value, 1))}
        disabled={value >= today}
        aria-label={t("common.nextDay")}
        className="grid size-10 place-items-center rounded-md hover:bg-concrete disabled:opacity-30"
      >
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}
