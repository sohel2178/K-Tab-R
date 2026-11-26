"use client";

import { useState } from "react";
import { BatteryCharging, CornerUpRight, Fuel, KeyRound, MapPin, Phone, ScanEye } from "lucide-react";
import { useI18n } from "@/i18n";
import type { MessageKey } from "@/i18n/en";
import { SevenSeg, SignalBars, TellTale, type LampState } from "./instruments";
import { vehicleLabel } from "./DeviceProvider";
import { duration } from "@/lib/format";
import { directionsUrl, streetViewUrl, validPoint } from "@/lib/geo";
import { fmtDhaka } from "@/lib/time";
import { isOn, runningState, VOLTAGE_KEYS } from "@/lib/vehicle";
import { useLiveSpeed } from "@/lib/liveReadings";
import { useNow } from "@/hooks/useNow";
import type { Device, Geo } from "@/types/models";

/** Readings shared by the full cluster and the compact phone summary. */
function useClusterState(device: Device, geo: Geo | undefined) {
  // null until mounted, so clock-dependent text matches the server HTML.
  const now = useNow(1000);
  // Eased by LiveVehicle; re-renders only when the whole number changes.
  const speed = useLiveSpeed() ?? geo?.speed ?? 0;
  const { running, stoppedFor } = now === null ? { running: false, stoppedFor: null } : runningState(geo, now);

  const lamp = (v: string | undefined, whenOff: LampState): LampState =>
    v === undefined || v === "" ? "off" : v.toUpperCase() !== "OFF" ? "green" : whenOff;
  const ignition: LampState = isOn(geo?.acc) ? "green" : "off";
  // A cut fuel line or lost charging is a warning, like a dashboard battery light.
  const charging = lamp(geo?.charging, "red");
  const fuel = lamp(geo?.fuel_line, "red");

  return { now, speed, running, stoppedFor, ignition, charging, fuel, label: vehicleLabel(device) };
}

/** One-row summary for the collapsed phone sheet: speed, vehicle + status, lamps. */
export function ClusterSummary({ device, geo }: { device: Device; geo: Geo | undefined }) {
  const { t } = useI18n();
  const { now, speed, running, stoppedFor, ignition, charging, fuel, label } = useClusterState(device, geo);
  const onOff = (s: LampState) => (s === "green" ? t("on") : t("off"));
  return (
    <div className="flex h-20 items-center gap-3 px-4 text-dash">
      <div className="flex shrink-0 items-end gap-1 text-saffron">
        <SevenSeg value={speed} digits={3} className="text-[34px] font-bold" label={t("common.kmh", { n: Math.round(speed) })} />
        <span className="mb-0.5 text-[11px] text-dash-dim">{t("live.speed")}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate font-semibold">{label}</p>
        <div className="min-w-0 overflow-hidden whitespace-nowrap [&>span]:max-w-full [&>span]:truncate">
          <StatusPill running={running} stoppedFor={stoppedFor} hasGeo={!!geo} mounted={now !== null} />
        </div>
      </div>
      <div className="flex shrink-0 gap-1.5">
        <TellTale size="sm" icon={KeyRound} label={t("live.ignition")} state={ignition} stateLabel={onOff(ignition)} />
        <TellTale size="sm" icon={BatteryCharging} label={t("live.charging")} state={charging} stateLabel={onOff(charging)} />
        <TellTale size="sm" icon={Fuel} label={t("live.fuelLine")} state={fuel} stateLabel={onOff(fuel)} />
      </div>
    </div>
  );
}

export function Cluster({
  device,
  geo,
  notice,
}: {
  device: Device;
  geo: Geo | undefined;
  notice?: string | null;
}) {
  const { t, n } = useI18n();
  const { now, speed, running, stoppedFor, ignition, charging, fuel, label } = useClusterState(device, geo);
  const odoKm = (geo?.milage ?? 0) / 1000;

  const voltageKey = VOLTAGE_KEYS[(geo?.voltage_level ?? "").trim().toLowerCase()] as MessageKey | undefined;

  return (
    <div className="flex flex-col text-dash">
      {/* Summary — what the phone's peek state shows */}
      <div className="px-5 pt-3 pb-5 md:pt-6">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="truncate text-lead font-semibold">{label}</h1>
          <StatusPill running={running} stoppedFor={stoppedFor} hasGeo={!!geo} mounted={now !== null} />
        </div>

        <div className="mt-4 flex items-end gap-2 text-saffron">
          <SevenSeg
            value={speed}
            digits={3}
            className="text-[64px] font-bold md:text-[72px]"
            label={t("common.kmh", { n: Math.round(speed) })}
          />
          <span className="mb-1 text-cap text-dash-dim">{t("live.speed")}</span>
        </div>
        <p className="mt-3 flex items-baseline gap-2">
          <span className="text-[12px] text-dash-dim">{t("live.odometer")}</span>
          <SevenSeg value={odoKm} digits={6} decimals={1} className="text-[15px] text-dash" />
          <span className="text-[12px] text-dash-dim">km</span>
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <TellTale icon={KeyRound} label={t("live.ignition")} state={ignition} stateLabel={ignition === "green" ? t("on") : t("off")} />
          <TellTale icon={BatteryCharging} label={t("live.charging")} state={charging} stateLabel={charging === "green" ? t("on") : t("off")} />
          <TellTale icon={Fuel} label={t("live.fuelLine")} state={fuel} stateLabel={fuel === "green" ? t("on") : t("off")} />
        </div>
      </div>

      {notice && (
        <p className="mx-5 mb-4 rounded-md border border-lamp-amber/30 bg-lamp-amber/10 px-3 py-2 text-cap text-lamp-amber">
          {notice}
        </p>
      )}

      {/* Readings */}
      <dl className="mx-5 divide-y divide-asphalt-line border-y border-asphalt-line text-body">
        <Row term={t("live.battery")}>{voltageKey ? t(voltageKey) : geo?.voltage_level || "–"}</Row>
        <Row term={t("live.externalVoltage")}>
          {geo?.external_voltage !== undefined ? `${n(geo.external_voltage, 2)} V` : "–"}
        </Row>
        <Row term={t("live.satellites")}>{geo?.number_of_satellite !== undefined ? n(geo.number_of_satellite) : "–"}</Row>
        <Row term={t("live.gsm")}>
          <SignalBars value={geo?.gsm_signal_strength} label={`${geo?.gsm_signal_strength ?? 0}%`} />
        </Row>
        <Row term={t("live.updated")}>{fmtDhaka(geo?.update_time, "d MMM, h:mm:ss a")}</Row>
      </dl>

      <Driver device={device} />
      <Address key={validPoint(geo) ? `${geo.lat.toFixed(3)},${geo.lng.toFixed(3)}` : "none"} geo={geo} />

      {validPoint(geo) && (
        <div className="grid grid-cols-2 gap-2 px-5 pt-2 pb-6">
          <ActionLink href={directionsUrl(geo)} icon={CornerUpRight}>
            {t("live.directions")}
          </ActionLink>
          <ActionLink href={streetViewUrl(geo)} icon={ScanEye}>
            {t("live.streetView")}
          </ActionLink>
        </div>
      )}
    </div>
  );
}

function StatusPill({
  running,
  stoppedFor,
  hasGeo,
  mounted,
}: {
  running: boolean;
  stoppedFor: number | null;
  hasGeo: boolean;
  mounted: boolean;
}) {
  const { t } = useI18n();
  if (!mounted) {
    // Same height as the real pill; text appears once the clock is known.
    return (
      <span aria-hidden className="inline-flex shrink-0 items-center gap-1.5 text-cap text-dash-dim">
        <span className="size-2 rounded-full bg-asphalt-line" />
        {"\u00a0"}
      </span>
    );
  }
  if (!hasGeo || stoppedFor === null) {
    return <span className="shrink-0 text-cap text-dash-dim">{t("live.noSignal")}</span>;
  }
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 text-cap ${running ? "text-lamp-green" : "text-lamp-red"}`}>
      <span aria-hidden className={`size-2 rounded-full ${running ? "bg-lamp-green" : "bg-lamp-red"}`} />
      {running ? t("live.running") : t("live.stoppedFor", { time: duration(t, stoppedFor) })}
    </span>
  );
}

function Row({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-dash-dim">{term}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

function Driver({ device }: { device: Device }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-4">
      <div className="min-w-0">
        <p className="text-[12px] text-dash-dim">{t("live.driver")}</p>
        <p className="truncate">{device.driver_name || t("live.noDriver")}</p>
        {device.driver_phone && <p className="text-cap text-dash-dim">{device.driver_phone}</p>}
      </div>
      {device.driver_phone && (
        <a
          href={`tel:${device.driver_phone}`}
          aria-label={t("live.callDriver")}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-lamp-green text-asphalt"
        >
          <Phone className="size-5" />
        </a>
      )}
    </div>
  );
}

function Address({ geo }: { geo: Geo | undefined }) {
  const { t } = useI18n();
  const [state, setState] = useState<{ status: "idle" | "loading" | "done" | "error"; text?: string }>({
    status: "idle",
  });
  if (!validPoint(geo)) return null;

  async function lookup() {
    if (!validPoint(geo)) return;
    setState({ status: "loading" });
    try {
      const res = await fetch(`/api/geocode?lat=${geo.lat}&lng=${geo.lng}`);
      const data = (await res.json()) as { address?: string };
      if (!res.ok || !data.address) throw new Error();
      setState({ status: "done", text: data.address });
    } catch {
      setState({ status: "error" });
    }
  }

  return (
    <div className="mx-5 mb-2 rounded-md bg-asphalt-2 px-3 py-3">
      {state.status === "done" ? (
        <p className="flex gap-2">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0 text-saffron" />
          <span>{state.text}</span>
        </p>
      ) : (
        <button
          type="button"
          onClick={lookup}
          disabled={state.status === "loading"}
          className="flex items-center gap-2 text-saffron hover:underline disabled:text-dash-dim"
        >
          <MapPin aria-hidden className="size-4" />
          {state.status === "loading" ? t("live.addressLoading") : t("live.showAddress")}
        </button>
      )}
      {state.status === "error" && <p className="mt-1 text-cap text-lamp-red">{t("live.addressFailed")}</p>}
    </div>
  );
}

function ActionLink({
  href,
  icon: Icon,
  children,
}: {
  href: string;
  icon: typeof MapPin;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-11 items-center justify-center gap-2 rounded-md border border-asphalt-line text-dash hover:border-dash-dim"
    >
      <Icon aria-hidden className="size-4" />
      {children}
    </a>
  );
}
