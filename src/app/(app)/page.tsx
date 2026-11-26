"use client";

import { ControlPosition, Map, RenderingType } from "@vis.gl/react-google-maps";
import { useCallback, useEffect, useState } from "react";
import { useDevice } from "@/components/DeviceProvider";
import { Cluster, ClusterSummary } from "@/components/Cluster";
import { BottomSheet } from "@/components/BottomSheet";
import { LIVE_ZOOM, MAP_ID, MAP_TYPES, MapsGate, TrafficLayer, type MapTypeId } from "@/components/map/MapKit";
import { Geofence } from "@/components/map/Geofence";
import { LiveVehicle } from "@/components/map/LiveVehicle";
import { useLiveGeo } from "@/hooks/useLiveGeo";
import { useIsDesktop } from "@/hooks/useMediaQuery";
import { useI18n } from "@/i18n";
import type { MessageKey } from "@/i18n/en";
import { api } from "@/lib/api";
import { validPoint, type LatLng } from "@/lib/geo";
import type { Boundary } from "@/types/models";

const DHAKA: LatLng = { lat: 23.8103, lng: 90.4125 };

export default function LivePage() {
  const { t } = useI18n();
  const { device, setDevice } = useDevice();
  // Off by default: each GPS leg animates over 10 s (Real time = 2 s).
  const [realTime, setRealTime] = useState(false);
  const [follow, setFollow] = useState(true);
  const [mapType, setMapType] = useState<MapTypeId>("roadmap");
  const [toast, setToast] = useState<{ text: string; tone: "ok" | "error" } | null>(null);

  const live = useLiveGeo(device.id, device.geo);
  const start = validPoint(device.geo) ? { lat: device.geo.lat, lng: device.geo.lng } : null;
  const stopFollowing = useCallback(() => setFollow(false), []);
  // Phones zoom with pinch; the +/− buttons only on desktop.
  const isDesktop = useIsDesktop();

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2800);
    return () => clearTimeout(id);
  }, [toast]);

  const saveBoundary = useCallback(
    async (b: Boundary) => {
      try {
        await api(`devices/${encodeURIComponent(device.id)}/update-boundary`, { method: "PUT", body: b });
        setDevice((d) => ({ ...d, boundary: b }));
        setToast({ text: t("live.geofenceSaved"), tone: "ok" });
      } catch {
        setToast({ text: t("live.geofenceFailed"), tone: "error" });
      }
    },
    [device.id, setDevice, t],
  );

  const notice =
    live.status === "static" ? t("live.firebaseMissing") : live.status === "error" ? t("live.firebaseError") : null;

  const cluster = <Cluster device={device} geo={live.geo} notice={notice} />;

  return (
    <div className="relative flex h-[calc(100dvh-64px-env(safe-area-inset-bottom))] overflow-hidden md:h-dvh">
      {/* Desktop: instrument cluster beside the map */}
      <aside className="hidden w-[360px] shrink-0 overflow-y-auto bg-asphalt md:block">{cluster}</aside>

      <section className="relative min-w-0 flex-1" aria-label="Map">
        <MapsGate>
          <Map
            defaultCenter={start ?? DHAKA}
            defaultZoom={start ? LIVE_ZOOM : 11}
            mapId={MAP_ID}
            mapTypeId={mapType}
            renderingType={RenderingType.VECTOR}
            gestureHandling="greedy"
            disableDefaultUI
            zoomControl={isDesktop}
            zoomControlOptions={{ position: ControlPosition.RIGHT_CENTER }}
            clickableIcons={false}
            className="h-full w-full"
          >
            <TrafficLayer />
            {device.boundary?.active && <Geofence boundary={device.boundary} onChange={saveBoundary} />}
            <LiveVehicle
              deviceId={device.id}
              vehicleType={device.vehicle_type}
              geo={live.geo}
              realTime={realTime}
              follow={follow}
              onUserPan={stopFollowing}
            />
          </Map>
        </MapsGate>

        <MapControls
          mapType={mapType}
          onMapType={setMapType}
          follow={follow}
          onFollow={setFollow}
          realTime={realTime}
          onRealTime={setRealTime}
        />

        {device.boundary?.active && (
          <p className="pointer-events-none absolute bottom-4 left-4 hidden max-w-xs rounded-md bg-paper/95 px-3 py-2 text-cap text-ink-soft shadow-sm md:block">
            {t("live.geofenceHelp")}
          </p>
        )}

        {toast && (
          <div
            role="status"
            className={`absolute top-[calc(env(safe-area-inset-top)+64px)] left-1/2 z-30 -translate-x-1/2 rounded-md px-4 py-2 text-cap font-medium shadow-md md:top-4 ${
              toast.tone === "ok" ? "bg-asphalt text-dash" : "bg-lamp-red text-paper"
            }`}
          >
            {toast.text}
          </div>
        )}
      </section>

      {/* Phone: the same cluster as a draggable bottom sheet */}
      <BottomSheet peek={104} className="md:hidden" summary={<ClusterSummary device={device} geo={live.geo} />}>
        {cluster}
      </BottomSheet>
    </div>
  );
}

const MAP_TYPE_KEYS: Record<MapTypeId, MessageKey> = {
  roadmap: "live.map.roadmap",
  satellite: "live.map.satellite",
  terrain: "live.map.terrain",
  hybrid: "live.map.hybrid",
};

function MapControls(props: {
  mapType: MapTypeId;
  onMapType: (m: MapTypeId) => void;
  follow: boolean;
  onFollow: (v: boolean) => void;
  realTime: boolean;
  onRealTime: (v: boolean) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="absolute top-[calc(env(safe-area-inset-top)+12px)] right-3 left-3 z-20 flex flex-col items-end gap-2 md:top-4 md:right-4 md:left-auto">
      <div role="radiogroup" aria-label={t("live.mapType")} className="flex rounded-md bg-paper p-0.5 shadow-md">
        {MAP_TYPES.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={props.mapType === m}
            onClick={() => props.onMapType(m)}
            className={`rounded-[5px] px-2.5 py-1.5 text-cap font-medium ${
              props.mapType === m ? "bg-asphalt text-dash" : "text-ink-soft hover:text-ink"
            }`}
          >
            {t(MAP_TYPE_KEYS[m])}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        <Toggle label={t("live.panning")} checked={props.follow} onChange={props.onFollow} />
        <Toggle label={t("live.realTime")} checked={props.realTime} onChange={props.onRealTime} />
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-cap font-medium shadow-md transition-colors ${
        checked ? "bg-asphalt text-dash" : "bg-paper text-ink-soft"
      }`}
    >
      <span
        aria-hidden
        className={`size-2 rounded-full ${checked ? "bg-saffron" : "border border-ink-soft/50"}`}
      />
      {label}
    </button>
  );
}
