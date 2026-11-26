"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChartColumn, Navigation, Settings } from "lucide-react";
import { useI18n } from "@/i18n";
import type { MessageKey } from "@/i18n/en";

const ITEMS: { href: string; key: MessageKey; icon: typeof Navigation; match: (p: string) => boolean }[] = [
  { href: "/", key: "nav.live", icon: Navigation, match: (p) => p === "/" },
  {
    href: "/reports",
    key: "nav.reports",
    icon: ChartColumn,
    match: (p) => p.startsWith("/reports") || p.startsWith("/playback"),
  },
  { href: "/alerts", key: "nav.alerts", icon: Bell, match: (p) => p.startsWith("/alerts") },
  { href: "/settings", key: "nav.settings", icon: Settings, match: (p) => p.startsWith("/settings") },
];

export function AppNav() {
  const { t } = useI18n();
  const pathname = usePathname();

  return (
    <>
      {/* Desktop / laptop: icon rail */}
      <nav
        aria-label="Main"
        className="sticky top-0 z-30 hidden h-dvh w-[76px] shrink-0 flex-col items-center gap-1 border-r border-asphalt-line bg-asphalt py-4 md:flex"
      >
        <Link href="/" className="mb-5 grid size-11 place-items-center overflow-hidden rounded-md bg-paper">
          <Image src="/logo.png" alt="SultanR" width={44} height={44} />
        </Link>
        {ITEMS.map(({ href, key, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex w-16 flex-col items-center gap-1 rounded-md py-2 text-[11px] font-medium transition-colors ${
                active ? "bg-asphalt-2 text-saffron" : "text-dash-dim hover:text-dash"
              }`}
            >
              <Icon aria-hidden className="size-5" strokeWidth={active ? 2.25 : 1.75} />
              {t(key)}
            </Link>
          );
        })}
      </nav>

      {/* Phone / iOS: bottom tab bar */}
      <nav
        aria-label="Main"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-asphalt-line bg-asphalt md:hidden"
      >
        <ul className="grid h-16 grid-cols-4">
          {ITEMS.map(({ href, key, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                    active ? "text-saffron" : "text-dash-dim"
                  }`}
                >
                  <Icon aria-hidden className="size-[22px]" strokeWidth={active ? 2.25 : 1.75} />
                  {t(key)}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
