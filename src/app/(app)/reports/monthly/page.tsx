"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { formatInTimeZone } from "date-fns-tz";
import { ChevronDown, ChevronLeft, ChevronRight, FileSpreadsheet, FileText } from "lucide-react";
import { useDevice, vehicleLabel } from "@/components/DeviceProvider";
import { LoadState, PageHeader } from "@/components/PageHeader";
import { useRequest } from "@/hooks/useRequest";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { duration } from "@/lib/format";
import { fmtDhaka, TZ } from "@/lib/time";
import { monthlyFuel } from "@/lib/vehicle";
import type { MonthlyData } from "@/types/models";

function currentMonth() {
  const [y, m] = formatInTimeZone(new Date(), TZ, "yyyy-MM").split("-").map(Number);
  return { y, m };
}

function MonthlyInner() {
  const { t, n, locale } = useI18n();
  const { device } = useDevice();
  const router = useRouter();
  const q = useSearchParams();
  const now = currentMonth();
  const y = Number(q.get("y")) || now.y;
  const m = Math.min(12, Math.max(1, Number(q.get("m")) || now.m)); // 1-based in the URL
  const isCurrent = y === now.y && m === now.m;
  const [open, setOpen] = useState<number | null>(null);
  const [exporting, setExporting] = useState<null | "xlsx" | "pdf">(null);

  const { data, loading, error, reload } = useRequest<MonthlyData[]>(`${device.id}:${y}-${m}`, (signal) =>
    api<MonthlyData[]>("locations/monthly", {
      body: { device_id: device.id, device_type: device.vehicle_type ?? 0, year: y, month: m - 1 },
      signal,
    }),
  );

  const rows = [...(data ?? [])].sort((a, b) => a._id.day - b._id.day);
  const totalKm = rows.reduce((s, d) => s + d.distance, 0) / 1000;
  const fuels = rows.map((d) => monthlyFuel(d, device));
  const totalFuel = device.mileage ? fuels.reduce<number>((s, f) => s + (f ?? 0), 0) : null;

  const go = (dy: number, dm: number) => {
    const d = new Date(Date.UTC(y + dy, m - 1 + dm, 1));
    router.replace(`/reports/monthly?y=${d.getUTCFullYear()}&m=${d.getUTCMonth() + 1}`);
    setOpen(null);
  };
  const monthName = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
  const fileLabel = `${y}-${String(m).padStart(2, "0")}`;

  async function doExport(kind: "xlsx" | "pdf") {
    setExporting(kind);
    try {
      const mod = await import("@/lib/exportMonthly");
      if (kind === "xlsx") await mod.exportMonthlyExcel(rows, device, fileLabel);
      else await mod.exportMonthlyPdf(rows, device, fileLabel);
    } finally {
      setExporting(null);
    }
  }

  return (
    <>
      <PageHeader
        back="/reports"
        title={t("reports.monthly")}
        subtitle={vehicleLabel(device)}
        actions={
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => go(0, -1)}
              aria-label={t("common.previousMonth")}
              className="grid size-10 place-items-center rounded-md hover:bg-concrete"
            >
              <ChevronLeft className="size-5" />
            </button>
            <span className="min-w-28 text-center font-medium">{monthName}</span>
            <button
              type="button"
              onClick={() => go(0, 1)}
              disabled={isCurrent}
              aria-label={t("common.nextMonth")}
              className="grid size-10 place-items-center rounded-md hover:bg-concrete disabled:opacity-30"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>
        }
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-4">
        <LoadState
          loading={loading}
          error={error}
          onRetry={reload}
          empty={!!data && rows.length === 0}
          emptyText={t("monthly.empty")}
        >
          <section className="grid grid-cols-2 overflow-hidden rounded-lg bg-asphalt text-dash">
            <div className="px-4 py-4">
              <span className="block text-[12px] text-dash-dim">{t("monthly.totalDistance")}</span>
              <span className="block text-title font-semibold text-saffron">{t("common.km", { n: n(totalKm, 2) })}</span>
            </div>
            <div className="border-l border-asphalt-line px-4 py-4">
              <span className="block text-[12px] text-dash-dim">{t("monthly.totalFuel")}</span>
              <span className={`block font-semibold ${totalFuel === null ? "text-lead" : "text-title"}`}>
                {totalFuel === null ? t("common.setMileage") : t("common.litres", { n: n(totalFuel, 2) })}
              </span>
            </div>
          </section>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => doExport("xlsx")}
              disabled={!!exporting}
              className="flex h-10 items-center gap-2 rounded-md border border-line bg-paper px-3 font-medium hover:border-ink-soft disabled:opacity-60"
            >
              <FileSpreadsheet aria-hidden className="size-4 text-lamp-green" />
              {exporting === "xlsx" ? t("monthly.exporting") : t("monthly.downloadExcel")}
            </button>
            <button
              type="button"
              onClick={() => doExport("pdf")}
              disabled={!!exporting}
              className="flex h-10 items-center gap-2 rounded-md border border-line bg-paper px-3 font-medium hover:border-ink-soft disabled:opacity-60"
            >
              <FileText aria-hidden className="size-4 text-lamp-red" />
              {exporting === "pdf" ? t("monthly.exporting") : t("monthly.downloadPdf")}
            </button>
          </div>

          <ol className="mt-4 overflow-hidden rounded-lg border border-line bg-paper">
            {rows.map((d, i) => {
              const expanded = open === i;
              const fuel = fuels[i];
              const dayKey = `${d._id.year}-${String(d._id.month + 1).padStart(2, "0")}-${String(d._id.day).padStart(2, "0")}`;
              return (
                <li key={dayKey} className="border-b border-line last:border-b-0">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setOpen(expanded ? null : i)}
                    className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-concrete/60"
                  >
                    <span className="w-8 text-lead font-semibold tabular-nums text-ink-soft">{n(d._id.day)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium tabular-nums">{t("common.km", { n: n(d.distance / 1000, 2) })}</span>
                      <span className="block text-cap text-ink-soft tabular-nums">
                        {fmtDhaka(d.start_time, "h:mm a")} – {fmtDhaka(d.end_time, "h:mm a")}
                      </span>
                    </span>
                    {fuel !== null && (
                      <span className="text-cap text-ink-soft tabular-nums">{t("common.litres", { n: n(fuel, 2) })}</span>
                    )}
                    <ChevronDown
                      aria-hidden
                      className={`size-4 text-ink-soft transition-transform ${expanded ? "rotate-180" : ""}`}
                    />
                  </button>
                  {expanded && (
                    <div className="border-t border-line bg-concrete/40 px-4 py-3 pl-16">
                      <dl className="grid grid-cols-3 gap-3 text-cap">
                        <div>
                          <dt className="text-ink-soft">{t("monthly.running")}</dt>
                          <dd className="font-medium">{duration(t, d.running_time)}</dd>
                        </div>
                        <div>
                          <dt className="text-ink-soft">{t("monthly.idle")}</dt>
                          <dd className="font-medium">{duration(t, d.idle_time)}</dd>
                        </div>
                        <div>
                          <dt className="text-ink-soft">{t("monthly.jam")}</dt>
                          <dd className="font-medium">{duration(t, d.congestion_time)}</dd>
                        </div>
                      </dl>
                      <Link
                        href={`/reports/daily?date=${dayKey}`}
                        className="mt-3 inline-flex items-center gap-1 font-medium text-saffron-deep hover:underline"
                      >
                        {t("monthly.openDay")}
                        <ChevronRight aria-hidden className="size-4" />
                      </Link>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </LoadState>
      </main>
    </>
  );
}

export default function MonthlyReportPage() {
  return (
    <Suspense>
      <MonthlyInner />
    </Suspense>
  );
}
