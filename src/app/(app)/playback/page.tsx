"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DateNav } from "@/components/DateNav";
import { useDevice, vehicleLabel } from "@/components/DeviceProvider";
import { LoadState, PageHeader } from "@/components/PageHeader";
import { RoutePlayback } from "@/components/RoutePlayback";
import { useRequest } from "@/hooks/useRequest";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { dateKeyParts, fmtDhaka, gsonDate, hhmmTo12, isDateKey } from "@/lib/time";
import type { Device, PlaybackLocation, TravelReportResponse } from "@/types/models";

type Mode = "trip" | "hour" | "day" | "range";

function buildRequest(mode: Mode, q: URLSearchParams, device: Device) {
  const base = { device_id: device.id, device_type: device.vehicle_type ?? 0 };
  const date = q.get("date") ?? "";
  switch (mode) {
    case "trip": {
      const start = q.get("start") ?? "";
      const end = q.get("end") ?? "";
      if (!isDateKey(date) || !start.includes(":") || !end.includes(":")) return null;
      return {
        path: "locations/start-end",
        body: { ...base, start: gsonDate(date, start), end: gsonDate(date, end) },
        range: false,
      };
    }
    case "hour": {
      const hour = Number(q.get("hour"));
      if (!isDateKey(date) || !Number.isInteger(hour) || hour < 0 || hour > 23) return null;
      return { path: "locations/hourly-locations", body: { ...base, ...dateKeyParts(date), hour }, range: false };
    }
    case "day":
      if (!isDateKey(date)) return null;
      return { path: "locations/daily-locations", body: { ...base, ...dateKeyParts(date) }, range: false };
    case "range": {
      const from = q.get("from");
      const to = q.get("to");
      if (!from || !to || Number.isNaN(Date.parse(from)) || Number.isNaN(Date.parse(to))) return null;
      return {
        path: "locations/range-locations-report",
        body: { ...base, start_time: new Date(from).toISOString(), end_time: new Date(to).toISOString() },
        range: true,
      };
    }
  }
}

function PlaybackInner() {
  const { t } = useI18n();
  const { device } = useDevice();
  const router = useRouter();
  const q = useSearchParams();
  const mode = (["trip", "hour", "day", "range"].includes(q.get("mode") ?? "") ? q.get("mode") : "day") as Mode;
  const req = buildRequest(mode, q, device);

  const { data, loading, error, reload } = useRequest<PlaybackLocation[]>(
    req ? `${req.path}:${JSON.stringify(req.body)}` : null,
    async (signal) => {
      if (!req) return [];
      if (req.range) {
        const r = await api<TravelReportResponse>(req.path, { body: req.body, signal });
        return r?.data ?? [];
      }
      return (await api<PlaybackLocation[]>(req.path, { body: req.body, signal })) ?? [];
    },
  );

  const date = q.get("date") ?? "";
  const subtitle =
    mode === "trip"
      ? `${date}, ${hhmmTo12(q.get("start") ?? "")} – ${hhmmTo12(q.get("end") ?? "")}`
      : mode === "hour"
        ? `${date}, ${hhmmTo12(`${q.get("hour")}:00`)}`
        : mode === "range"
          ? `${fmtDhaka(q.get("from"), "d MMM yyyy, h:mm a")} – ${fmtDhaka(q.get("to"), "d MMM yyyy, h:mm a")}`
          : date;

  const back = mode === "range" ? "/reports/range" : `/reports/daily?date=${date}`;

  return (
    <div className="flex min-h-[calc(100dvh-64px-env(safe-area-inset-bottom))] flex-col md:h-dvh md:min-h-0">
      <PageHeader
        dark
        wide
        back={back}
        title={t(`playback.title.${mode}`)}
        subtitle={[vehicleLabel(device), mode === "day" ? "" : subtitle].filter(Boolean).join(", ")}
        actions={
          mode === "day" && isDateKey(date) ? (
            <div className="rounded-md bg-paper text-ink">
              <DateNav value={date} onChange={(d) => router.replace(`/playback?mode=day&date=${d}`)} />
            </div>
          ) : undefined
        }
      />
      <LoadState loading={!!req && loading} error={!req || error} onRetry={reload}>
        <RoutePlayback locations={data ?? []} vehicleType={device.vehicle_type} />
      </LoadState>
    </div>
  );
}

export default function PlaybackPage() {
  return (
    <Suspense>
      <PlaybackInner />
    </Suspense>
  );
}
