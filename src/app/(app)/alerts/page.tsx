"use client";

import { useState } from "react";
import { Check, MapPin, Trash2 } from "lucide-react";
import { useDevice, vehicleLabel } from "@/components/DeviceProvider";
import { LoadState, PageHeader } from "@/components/PageHeader";
import { useRequest } from "@/hooks/useRequest";
import { useI18n } from "@/i18n";
import { api } from "@/lib/api";
import { pinUrl } from "@/lib/geo";
import { fmtDhaka } from "@/lib/time";
import type { Alert } from "@/types/models";

export default function AlertsPage() {
  const { t } = useI18n();
  const { device } = useDevice();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const { data, setData, loading, error, reload } = useRequest<Alert[]>(`alerts:${device.id}`, (signal) =>
    api<Alert[]>(`alerts/device_alerts/${encodeURIComponent(device.id)}`, { signal }),
  );
  const alerts = [...(data ?? [])].sort((a, b) => Date.parse(b.date ?? "") - Date.parse(a.date ?? ""));

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function remove(ids: string[]) {
    if (ids.length === 0) return;
    const ok = window.confirm(ids.length === 1 ? t("alerts.confirmOne") : t("alerts.confirmMany", { n: ids.length }));
    if (!ok) return;
    setBusy(true);
    try {
      if (ids.length === 1) await api(`alerts/${encodeURIComponent(ids[0])}`, { method: "DELETE" });
      else await api("alerts/deleteMany", { body: { ids } });
      setData((d) => (d ?? []).filter((a) => !ids.includes(a._id)));
      setSelected(new Set());
      setSelecting(false);
      setMessage(t("alerts.deleted"));
    } catch {
      setMessage(t("alerts.deleteFailed"));
    } finally {
      setBusy(false);
      setTimeout(() => setMessage(null), 2500);
    }
  }

  return (
    <>
      <PageHeader
        title={t("alerts.title")}
        subtitle={vehicleLabel(device)}
        actions={
          alerts.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSelecting((s) => !s);
                setSelected(new Set());
              }}
              className="rounded-md px-3 py-2 font-medium text-saffron-deep hover:bg-concrete"
            >
              {selecting ? t("alerts.done") : t("alerts.select")}
            </button>
          )
        }
      />
      <main className="mx-auto w-full max-w-3xl px-4 py-4">
        <LoadState
          loading={loading}
          error={error}
          onRetry={reload}
          empty={!!data && alerts.length === 0}
          emptyText={t("alerts.empty")}
        >
          <ul className="overflow-hidden rounded-lg border border-line bg-paper">
            {alerts.map((a) => {
              const isSel = selected.has(a._id);
              const hasPlace = (a.lat ?? 0) > 0 && (a.lng ?? 0) > 0;
              return (
                <li key={a._id} className={`flex gap-3 border-b border-line px-4 py-3 last:border-b-0 ${isSel ? "bg-saffron/8" : ""}`}>
                  {selecting && (
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={isSel}
                      aria-label={a.title ?? ""}
                      onClick={() => toggle(a._id)}
                      className={`mt-1 grid size-5 shrink-0 place-items-center rounded border ${
                        isSel ? "border-saffron bg-saffron text-paper" : "border-ink-soft/50"
                      }`}
                    >
                      {isSel && <Check className="size-3.5" strokeWidth={3} />}
                    </button>
                  )}
                  <div className="min-w-0 flex-1" onClick={selecting ? () => toggle(a._id) : undefined}>
                    <p className="font-semibold">{a.title}</p>
                    {a.message && <p className="text-ink-soft">{a.message}</p>}
                    <p className="mt-1 text-cap text-ink-soft">{fmtDhaka(a.date, "d MMM yyyy, h:mm a")}</p>
                  </div>
                  {!selecting && (
                    <div className="flex shrink-0 items-start gap-1">
                      {hasPlace && (
                        <a
                          href={pinUrl({ lat: a.lat!, lng: a.lng! })}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={t("alerts.showOnMap")}
                          className="grid size-9 place-items-center rounded-md text-route hover:bg-concrete"
                        >
                          <MapPin className="size-5" />
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => remove([a._id])}
                        aria-label={t("common.delete")}
                        className="grid size-9 place-items-center rounded-md text-ink-soft hover:bg-concrete hover:text-lamp-red"
                      >
                        <Trash2 className="size-5" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </LoadState>
      </main>

      {selecting && selected.size > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-30 border-t border-line bg-paper p-3 md:bottom-0 md:left-[76px]">
          <div className="mx-auto max-w-3xl">
            <button
              type="button"
              disabled={busy}
              onClick={() => remove([...selected])}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-lamp-red font-semibold text-paper disabled:opacity-60"
            >
              <Trash2 aria-hidden className="size-5" />
              {t("alerts.deleteSelected", { n: selected.size })}
            </button>
          </div>
        </div>
      )}

      {message && (
        <div role="status" className="fixed top-[calc(env(safe-area-inset-top)+72px)] left-1/2 z-40 -translate-x-1/2 rounded-md bg-asphalt px-4 py-2 text-cap text-dash shadow-md">
          {message}
        </div>
      )}
    </>
  );
}
