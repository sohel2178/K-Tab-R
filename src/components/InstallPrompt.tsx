"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Share, X } from "lucide-react";
import { useI18n } from "@/i18n";
import { isIOS, isStandalone } from "@/lib/platform";

export { isIOS, isStandalone };

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    emit();
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Install state shared by the settings page and the iOS hint. */
export function useInstall() {
  const canPrompt = useSyncExternalStore(
    subscribe,
    () => deferred !== null,
    () => false,
  );
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  useEffect(() => {
    setStandalone(isStandalone());
    setIos(isIOS());
  }, []);

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    deferred = null;
    emit();
  }

  return { canPrompt, standalone, ios, install };
}

const DISMISS_KEY = "sultanr.iosInstallHint";

/** One-time hint for iPhone/iPad Safari, which has no install prompt. */
export function InstallPrompt() {
  const { t } = useI18n();
  const { standalone, ios } = useInstall();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (ios && !standalone && !localStorage.getItem(DISMISS_KEY)) {
      const id = setTimeout(() => setShow(true), 2500);
      return () => clearTimeout(id);
    }
  }, [ios, standalone]);

  if (!show) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setShow(false);
  };

  return (
    <div
      role="dialog"
      aria-labelledby="ios-install-title"
      className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 rounded-lg bg-paper p-4 shadow-[0_12px_40px_-12px_rgb(27_37_45/0.45)] md:hidden"
    >
      <div className="flex items-start gap-3">
        <Share aria-hidden className="mt-0.5 size-5 shrink-0 text-route" />
        <div className="min-w-0 flex-1">
          <p id="ios-install-title" className="font-semibold">
            {t("install.iosTitle")}
          </p>
          <p className="mt-1 text-ink-soft">{t("install.iosBody")}</p>
        </div>
        <button type="button" onClick={dismiss} aria-label={t("install.dismiss")} className="-m-1 p-1 text-ink-soft">
          <X className="size-5" />
        </button>
      </div>
    </div>
  );
}
