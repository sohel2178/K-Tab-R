"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useDevice, vehicleLabel } from "@/components/DeviceProvider";
import { DateNav } from "@/components/DateNav";
import { LoadState, PageHeader } from "@/components/PageHeader";
import { Tabs } from "@/components/Tabs";
import { useRequest } from "@/hooks/useRequest";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { dateKeyParts, isDateKey, todayKey } from "@/lib/time";
import type { SpeedResponse } from "@/types/models";

type Tab = "timeline" | "frequency";

function minuteLabel(min: number) {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

function SpeedInner() {
  const { t, n } = useI18n();
  const { device } = useDevice();
  const router = useRouter();
  const q = useSearchParams();
  const date = isDateKey(q.get("date")) ? q.get("date")! : todayKey();
  const [tab, setTab] = useState<Tab>("timeline");

  const { data, loading, error, reload } = useRequest<SpeedResponse>(`${device.id}:${date}`, (signal) =>
    api<SpeedResponse>("locations/speed-report", { body: { id: device.id, ...dateKeyParts(date) }, signal }),
  );

  const timeline = [...(data?.data ?? [])].sort((a, b) => a.time - b.time);
  const freq = [...(data?.frequency ?? [])]
    .sort((a, b) => a._id - b._id)
    .map((f) => ({ ...f, label: t("speed.bucket", { from: f._id, to: f._id + 10 }) }));
  const info = data?.info;
  const empty = !!data && timeline.length === 0 && freq.length === 0;

  return (
    <>
      <PageHeader
        back="/reports"
        title={t("reports.speed")}
        subtitle={vehicleLabel(device)}
        actions={<DateNav value={date} onChange={(d) => router.replace(`/reports/speed?date=${d}`)} />}
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-4">
        <LoadState loading={loading} error={error} onRetry={reload} empty={empty} emptyText={t("speed.empty")}>
          <section className="grid grid-cols-3 overflow-hidden rounded-lg bg-asphalt text-dash">
            {[
              { k: "speed.max" as const, v: info?.max, accent: true },
              { k: "speed.avg" as const, v: info?.avg },
              { k: "speed.min" as const, v: info?.min },
            ].map(({ k, v, accent }, i) => (
              <div key={k} className={`px-4 py-4 ${i ? "border-l border-asphalt-line" : ""}`}>
                <span className="block text-[12px] text-dash-dim">{t(k)}</span>
                <span className={`block text-lead font-semibold sm:text-title ${accent ? "text-saffron" : ""}`}>
                  {t("common.kmh", { n: n(v ?? 0) })}
                </span>
              </div>
            ))}
          </section>

          <Tabs<Tab>
            className="mt-5"
            value={tab}
            onChange={setTab}
            options={[
              { value: "timeline", label: t("speed.tab.timeline") },
              { value: "frequency", label: t("speed.tab.frequency") },
            ]}
          />

          <figure className="mt-3 rounded-lg border border-line bg-paper p-4">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                {tab === "timeline" ? (
                  <LineChart data={timeline} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                    <CartesianGrid vertical={false} stroke="#e3e8e5" />
                    <XAxis
                      dataKey="time"
                      type="number"
                      domain={["dataMin", "dataMax"]}
                      tickFormatter={minuteLabel}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={32}
                    />
                    <YAxis tickLine={false} axisLine={false} unit="" />
                    <Tooltip
                      labelFormatter={(v) => minuteLabel(Number(v))}
                      formatter={(v, name) => [t("common.kmh", { n: n(Number(v)) }), String(name)]}
                    />
                    <Legend iconType="plainline" />
                    <Line type="monotone" dataKey="max" name={t("speed.series.max")} stroke="#e5484d" dot={false} strokeWidth={1.5} />
                    <Line type="monotone" dataKey="avg" name={t("speed.series.avg")} stroke="#f18905" dot={false} strokeWidth={2.25} />
                    <Line type="monotone" dataKey="min" name={t("speed.series.min")} stroke="#2563eb" dot={false} strokeWidth={1.5} />
                  </LineChart>
                ) : (
                  <BarChart data={freq} margin={{ top: 4, right: 8, bottom: 0, left: -16 }}>
                    <CartesianGrid vertical={false} stroke="#e3e8e5" />
                    <XAxis dataKey="_id" tickLine={false} axisLine={false} tickFormatter={(v: number) => `${v}`} />
                    <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: "rgb(27 37 45 / 0.06)" }}
                      labelFormatter={(_, p) => (p?.[0]?.payload as { label?: string } | undefined)?.label ?? ""}
                      formatter={(v) => [n(Number(v)), t("speed.count")]}
                    />
                    <Bar dataKey="count" fill="#f18905" radius={[3, 3, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </figure>
        </LoadState>
      </main>
    </>
  );
}

export default function SpeedReportPage() {
  return (
    <Suspense>
      <SpeedInner />
    </Suspense>
  );
}
