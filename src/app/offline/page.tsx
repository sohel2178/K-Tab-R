"use client";

import { useEffect } from "react";
import { WifiOff } from "lucide-react";
import { useI18n } from "@/i18n";

export default function OfflinePage() {
  const { t } = useI18n();

  useEffect(() => {
    const back = () => window.location.reload();
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, []);

  return (
    <main className="pt-safe pb-safe grid min-h-dvh place-items-center bg-asphalt px-6 text-dash">
      <div className="max-w-sm">
        <WifiOff aria-hidden className="mb-6 size-10 text-lamp-amber" />
        <h1 className="text-title font-semibold">{t("offline.title")}</h1>
        <p className="mt-3 text-dash-dim">{t("offline.body")}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-8 h-11 rounded-md bg-saffron px-5 font-semibold text-asphalt"
        >
          {t("offline.retry")}
        </button>
      </div>
    </main>
  );
}
