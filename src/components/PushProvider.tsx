"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Bell, X } from "lucide-react";
import { useI18n } from "@/i18n";
import { useDevice } from "./DeviceProvider";
import { currentPushStatus, disablePush, enablePush, listenForeground, syncPush, type PushStatus } from "@/lib/push";

interface PushCtx {
  status: PushStatus | null; // null until known (client only)
  busy: boolean;
  error: boolean;
  turnOn: () => Promise<void>;
  turnOff: () => Promise<void>;
}

const Ctx = createContext<PushCtx | null>(null);
const DISMISS_KEY = "sultanr.pushPromptDismissed";

export function PushProvider({ children }: { children: React.ReactNode }) {
  const { device } = useDevice();
  const [status, setStatus] = useState<PushStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  // On every start: report status fast, then (if allowed) refresh the token
  // and re-join the vehicle's topic — the Android subscribe-on-login.
  useEffect(() => {
    let alive = true;
    void (async () => {
      const quick = await currentPushStatus(device.id);
      if (alive) setStatus(quick);
      try {
        const synced = await syncPush(device.id);
        if (alive) setStatus(synced);
      } catch {
        /* keep the quick status; Settings can retry */
      }
    })();
    return () => {
      alive = false;
    };
  }, [device.id]);

  // Show messages as notifications while the app is open, too.
  useEffect(() => {
    if (status !== "on") return;
    let off: (() => void) | undefined;
    void listenForeground().then((u) => (off = u));
    return () => off?.();
  }, [status]);

  const turnOn = useCallback(async () => {
    setBusy(true);
    setError(false);
    try {
      setStatus(await enablePush(device.id));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }, [device.id]);

  const turnOff = useCallback(async () => {
    setBusy(true);
    try {
      await disablePush(true);
      setStatus("off");
    } finally {
      setBusy(false);
    }
  }, []);

  return (
    <Ctx.Provider value={{ status, busy, error, turnOn, turnOff }}>
      {children}
      <PushPrompt />
    </Ctx.Provider>
  );
}

export function usePush(): PushCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePush must be used inside PushProvider");
  return v;
}

/** One-time card on the live screen inviting the user to turn alerts on. */
function PushPrompt() {
  const { t } = useI18n();
  const pathname = usePathname();
  const { status, busy, error, turnOn } = usePush();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    setDismissed(!!localStorage.getItem(DISMISS_KEY));
  }, []);

  const relevant = status === "off" || status === "needs-install" || (status === "not-configured" && !dismissed);
  if (pathname !== "/" || dismissed || !relevant) return null;
  // Already decided in the browser (granted/denied) — only prompt while undecided.
  if (status === "off" && typeof Notification !== "undefined" && Notification.permission !== "default") return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="push-prompt-title"
      className="fixed inset-x-3 bottom-[calc(64px+104px+12px+env(safe-area-inset-bottom))] z-40 rounded-lg bg-paper p-4 shadow-[0_12px_40px_-12px_rgb(27_37_45/0.45)] md:inset-x-auto md:right-6 md:bottom-6 md:w-[360px]"
    >
      <div className="flex items-start gap-3">
        <Bell aria-hidden className="mt-0.5 size-5 shrink-0 text-saffron-deep" />
        <div className="min-w-0 flex-1">
          <p id="push-prompt-title" className="font-semibold">
            {t("push.cardTitle")}
          </p>
          <p className="mt-1 text-ink-soft">
            {status === "needs-install"
              ? t("push.cardInstall")
              : status === "not-configured"
                ? t("push.status.notConfigured")
                : t("push.cardBody")}
          </p>
          {error && <p className="mt-1 text-cap text-lamp-red">{t("push.error")}</p>}
          {status === "off" && (
            <button
              type="button"
              onClick={turnOn}
              disabled={busy}
              className="mt-3 h-10 rounded-md bg-asphalt px-4 font-semibold text-dash disabled:opacity-60"
            >
              {busy ? t("push.working") : t("push.turnOn")}
            </button>
          )}
        </div>
        <button type="button" onClick={dismiss} aria-label={t("install.dismiss")} className="-m-1 p-1 text-ink-soft">
          <X className="size-5" />
        </button>
      </div>
    </div>
  );
}
