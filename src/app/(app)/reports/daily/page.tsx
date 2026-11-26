"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChevronRight, Route } from "lucide-react";
import { useDevice, vehicleLabel } from "@/components/DeviceProvider";
import { DateNav } from "@/components/DateNav";
import { LoadState, PageHeader } from "@/components/PageHeader";
import { Tabs } from "@/components/Tabs";
import { useRequest } from "@/hooks/useRequest";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { duration } from "@/lib/format";
import { dateKeyParts, hhmmTo12, isDateKey, todayKey } from "@/lib/time";
import { fuelLitres } from "@/lib/vehicle";
import type { DailyReportResponse } from "@/types/models";

type Tab = "trips" | "hourly" | "chart";

function DailyInner() {
  const { t, n } = useI18n();
  const { device } = useDevice();
  const router = useRouter();
  const q = useSearchParams();
  const date = isDateKey(q.get("date")) ? q.get("date")! : todayKey();
  const [tab, setTab] = useState<Tab>("trips");

  const { data, loading, error, reload } = useRequest<DailyReportResponse>(`${device.id}:${date}`, (signal) =>
    api<DailyReportResponse>("locations/daily-report", {
      body: { device_id: device.id, device_type: device.vehicle_type ?? 0, ...dateKeyParts(date) },
      signal,
    }),
  );

  const fuel = data ? fuelLitres(data.total_distance * 1000, data.congestion_time, device) : null;
  const trips = data?.trip_report ?? [];
  const hours = [...(data?.hourly_report ?? [])].sort((a, b) => a._id - b._id);
  const chart = Array.from({ length: 24 }, (_, h) => ({
    hour: h,
    km: hours.find((x) => x._id === h)?.distance ?? 0,
  }));

  return (
    <>
      <PageHeader
        back="/reports"
        title={t("reports.daily")}
        subtitle={vehicleLabel(device)}
        actions={<DateNav value={date} onChange={(d) => router.replace(`/reports/daily?date=${d}`)} />}
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-4">
        <LoadState loading={loading} error={error} onRetry={reload}>
          {data && (
            <>
              <section className="grid grid-cols-2 overflow-hidden rounded-lg bg-asphalt sm:grid-cols-3 text-dash">
                <Link
                  href={`/playback?mode=day&date=${date}`}
                  className="group col-span-2 flex items-center justify-between gap-3 border-b border-asphalt-line px-4 py-4 sm:col-span-1 sm:border-b-0"
                >
                  <span>
                    <span className="block text-[12px] text-dash-dim">{t("daily.distance")}</span>
                    <span className="block text-title font-semibold text-saffron">
                      {t("common.km", { n: n(data.total_distance, 2) })}
                    </span>
                  </span>
                  <span className="flex items-center gap-1 text-cap text-dash-dim group-hover:text-dash">
                    <Route aria-hidden className="size-4" />
                    <span className="sm:sr-only">{t("daily.replayDay")}</span>
                  </span>
                </Link>
                <Stat divider="sm" label={t("daily.runningTime")} value={duration(t, data.running_time)} />
                <Stat
                  divider="always"
                  label={t("daily.fuel")}
                  value={fuel === null ? t("common.setMileage") : t("common.litres", { n: n(fuel, 2) })}
                />
              </section>

              <Tabs<Tab>
                className="mt-5"
                value={tab}
                onChange={setTab}
                options={[
                  { value: "trips", label: t("daily.tab.trips") },
                  { value: "hourly", label: t("daily.tab.hourly") },
                  { value: "chart", label: t("daily.tab.chart") },
                ]}
              />

              <div className="mt-3">
                {tab === "trips" &&
                  (trips.length === 0 ? (
                    <Empty text={t("daily.empty")} />
                  ) : (
                    <ol className="overflow-hidden rounded-lg border border-line bg-paper">
                      {trips.map((tr, i) => {
                        const moving = tr.status === "ON";
                        const playable = tr.start.includes(":") && tr.end.includes(":");
                        const inner = (
                          <>
                            <span
                              aria-hidden
                              className={`h-10 w-1 shrink-0 rounded-full ${moving ? "bg-lamp-green" : "bg-lamp-red"}`}
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium tabular-nums">
                                {hhmmTo12(tr.start)} – {hhmmTo12(tr.end)}
                              </span>
                              <span className="block text-cap text-ink-soft">
                                {moving ? t("daily.trip.on") : t("daily.trip.off")}, {duration(t, tr.duration)}
                                {!playable && `, ${t("daily.trip.noLocations")}`}
                              </span>
                            </span>
                            <span className="text-right tabular-nums">{t("common.km", { n: n(tr.distance, 2) })}</span>
                            {playable && <ChevronRight aria-hidden className="size-4 text-ink-soft" />}
                          </>
                        );
                        return (
                          <li key={i} className="border-b border-line last:border-b-0">
                            {playable ? (
                              <Link
                                href={`/playback?mode=trip&date=${date}&start=${tr.start}&end=${tr.end}`}
                                className="flex items-center gap-3 px-4 py-3 hover:bg-concrete/60"
                              >
                                {inner}
                              </Link>
                            ) : (
                              <div className="flex items-center gap-3 px-4 py-3">{inner}</div>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  ))}

                {tab === "hourly" &&
                  (hours.length === 0 ? (
                    <Empty text={t("daily.empty")} />
                  ) : (
                    <ol className="overflow-hidden rounded-lg border border-line bg-paper">
                      {hours.map((h) => (
                        <li key={h._id} className="border-b border-line last:border-b-0">
                          <Link
                            href={`/playback?mode=hour&date=${date}&hour=${h._id}`}
                            className="flex items-center gap-3 px-4 py-3 hover:bg-concrete/60"
                          >
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium tabular-nums">
                                {t("daily.hour", {
                                  from: hhmmTo12(`${h._id}:00`),
                                  to: hhmmTo12(`${(h._id + 1) % 24}:00`),
                                })}
                              </span>
                              {h.start && h.end && (
                                <span className="block text-cap text-ink-soft tabular-nums">
                                  {hhmmTo12(h.start)} – {hhmmTo12(h.end)}
                                </span>
                              )}
                            </span>
                            <span className="tabular-nums">{t("common.km", { n: n(h.distance, 2) })}</span>
                            <ChevronRight aria-hidden className="size-4 text-ink-soft" />
                          </Link>
                        </li>
                      ))}
                    </ol>
                  ))}

                {tab === "chart" && (
                  <figure className="rounded-lg border border-line bg-paper p-4">
                    <figcaption className="mb-3 text-cap text-ink-soft">{t("daily.chartLabel")}</figcaption>
                    <div className="h-72">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chart} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
                          <CartesianGrid vertical={false} stroke="#e3e8e5" />
                          <XAxis dataKey="hour" tickLine={false} axisLine={false} interval={2} />
                          <YAxis tickLine={false} axisLine={false} />
                          <Tooltip
                            cursor={{ fill: "rgb(27 37 45 / 0.06)" }}
                            formatter={(v) => [t("common.km", { n: n(Number(v), 2) }), t("daily.distance")]}
                            labelFormatter={(h) => hhmmTo12(`${Number(h)}:00`)}
                          />
                          <Bar dataKey="km" fill="#f18905" radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </figure>
                )}
              </div>
            </>
          )}
        </LoadState>
      </main>
    </>
  );
}

function Stat({ label, value, divider }: { label: string; value: string; divider: "sm" | "always" }) {
  return (
    <div className={`border-asphalt-line px-4 py-4 ${divider === "always" ? "border-l" : "sm:border-l"}`}>
      <span className="block text-[12px] text-dash-dim">{label}</span>
      <span className="block text-lead font-semibold">{value}</span>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="rounded-lg border border-dashed border-line px-4 py-10 text-center text-ink-soft">{text}</p>;
}

export default function DailyReportPage() {
  return (
    <Suspense>
      <DailyInner />
    </Suspense>
  );
}
