"use client";

import Link from "next/link";
import { CalendarDays, CalendarRange, ChevronRight, Gauge, Route, Sun } from "lucide-react";
import { useDevice, vehicleLabel } from "@/components/DeviceProvider";
import { PageHeader } from "@/components/PageHeader";
import { useI18n } from "@/i18n";
import type { MessageKey } from "@/i18n/en";
import { todayKey } from "@/lib/time";

export default function ReportsPage() {
  const { t } = useI18n();
  const { device } = useDevice();
  const today = todayKey();

  const items: { href: string; title: MessageKey; help: MessageKey; icon: typeof Sun }[] = [
    { href: `/reports/daily?date=${today}`, title: "reports.daily", help: "reports.dailyHelp", icon: Sun },
    { href: `/playback?mode=day&date=${today}`, title: "reports.travel", help: "reports.travelHelp", icon: Route },
    { href: "/reports/range", title: "reports.range", help: "reports.rangeHelp", icon: CalendarRange },
    { href: "/reports/monthly", title: "reports.monthly", help: "reports.monthlyHelp", icon: CalendarDays },
    { href: `/reports/speed?date=${today}`, title: "reports.speed", help: "reports.speedHelp", icon: Gauge },
  ];

  return (
    <>
      <PageHeader title={t("reports.title")} subtitle={vehicleLabel(device)} />
      <main className="mx-auto w-full max-w-3xl px-4 py-4">
        <ul className="overflow-hidden rounded-lg border border-line bg-paper">
          {items.map(({ href, title, help, icon: Icon }) => (
            <li key={href} className="border-b border-line last:border-b-0">
              <Link href={href} className="flex items-center gap-4 px-4 py-4 hover:bg-concrete/60">
                <Icon aria-hidden className="size-6 shrink-0 text-saffron-deep" strokeWidth={1.75} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{t(title)}</span>
                  <span className="block text-cap text-ink-soft">{t(help)}</span>
                </span>
                <ChevronRight aria-hidden className="size-5 text-ink-soft" />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
