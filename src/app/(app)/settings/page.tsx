"use client";

import { Bell, BellOff, Download, LogOut, Phone } from "lucide-react";
import { useDevice, vehicleLabel } from "@/components/DeviceProvider";
import { useInstall } from "@/components/InstallPrompt";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { PageHeader } from "@/components/PageHeader";
import { usePush } from "@/components/PushProvider";
import type { MessageKey } from "@/i18n/en";
import { useI18n } from "@/i18n";
import { logout } from "@/lib/api";

const SUPPORT = "+8801810178344";
const SALES = ["+8801409962099", "+8801409962090"];

export default function SettingsPage() {
  const { t } = useI18n();
  const { device } = useDevice();
  const { canPrompt, standalone, ios, install } = useInstall();

  return (
    <>
      <PageHeader title={t("settings.title")} />
      <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-4">
        <Section title={t("settings.vehicle")}>
          <dl className="space-y-1">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-soft">{t("login.code")}</dt>
              <dd className="font-medium">{device.code ?? "–"}</dd>
            </div>
            {device.registration_number && (
              <div className="flex justify-between gap-4">
                <dt className="text-ink-soft">{t("settings.registration")}</dt>
                <dd className="font-medium">{vehicleLabel(device)}</dd>
              </div>
            )}
          </dl>
        </Section>

        <Section title={t("settings.language")}>
          <LanguageSwitch />
        </Section>

        <NotificationsSection />

        <Section title={t("settings.install")}>
          {standalone ? (
            <p className="text-ink-soft">{t("settings.installed")}</p>
          ) : (
            <>
              <p className="text-ink-soft">{t("settings.installHelp")}</p>
              {canPrompt ? (
                <button
                  type="button"
                  onClick={install}
                  className="mt-3 flex h-11 items-center gap-2 rounded-md bg-asphalt px-4 font-semibold text-dash"
                >
                  <Download aria-hidden className="size-5" />
                  {t("settings.installButton")}
                </button>
              ) : ios ? (
                <p className="mt-2 font-medium">{t("settings.iosInstall")}</p>
              ) : null}
            </>
          )}
        </Section>

        <Section title={t("settings.support")}>
          <ul className="space-y-2">
            <ContactLine label={t("settings.supportLine")} phone={SUPPORT} />
            {SALES.map((p) => (
              <ContactLine key={p} label={t("settings.salesLine")} phone={p} />
            ))}
          </ul>
          <p className="mt-3 text-cap text-ink-soft">{t("settings.company")}</p>
        </Section>

        <button
          type="button"
          onClick={() => logout()}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-lamp-red/40 bg-paper font-semibold text-lamp-red hover:bg-lamp-red/5"
        >
          <LogOut aria-hidden className="size-5" />
          {t("settings.signOut")}
        </button>
      </main>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-paper p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function ContactLine({ label, phone }: { label: string; phone: string }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span>
        <span className="block text-cap text-ink-soft">{label}</span>
        <span className="tabular-nums">{phone.replace("+880", "0")}</span>
      </span>
      <a
        href={`tel:${phone}`}
        aria-label={`${label} ${phone}`}
        className="grid size-10 place-items-center rounded-full bg-concrete text-ink hover:bg-line"
      >
        <Phone className="size-4" />
      </a>
    </li>
  );
}

const PUSH_STATUS_KEYS: Record<string, MessageKey> = {
  on: "push.status.on",
  off: "push.status.off",
  blocked: "push.status.blocked",
  "needs-install": "push.status.needsInstall",
  unsupported: "push.status.unsupported",
  "not-configured": "push.status.notConfigured",
};

function NotificationsSection() {
  const { t } = useI18n();
  const { status, busy, error, turnOn, turnOff } = usePush();
  return (
    <Section title={t("push.title")}>
      <p className="text-ink-soft">{status ? t(PUSH_STATUS_KEYS[status]) : "\u00a0"}</p>
      {error && <p className="mt-1 text-cap text-lamp-red">{t("push.error")}</p>}
      {status === "on" && (
        <button
          type="button"
          onClick={turnOff}
          disabled={busy}
          className="mt-3 flex h-11 items-center gap-2 rounded-md border border-line px-4 font-semibold disabled:opacity-60"
        >
          <BellOff aria-hidden className="size-5" />
          {t("push.turnOff")}
        </button>
      )}
      {(status === "off" || status === "not-configured") && (
        <button
          type="button"
          onClick={turnOn}
          disabled={busy}
          className="mt-3 flex h-11 items-center gap-2 rounded-md bg-asphalt px-4 font-semibold text-dash disabled:opacity-60"
        >
          <Bell aria-hidden className="size-5" />
          {busy ? t("push.working") : t("push.turnOn")}
        </button>
      )}
    </Section>
  );
}
