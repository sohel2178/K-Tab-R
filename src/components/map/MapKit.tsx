"use client";

import { APIProvider, useMap } from "@vis.gl/react-google-maps";
import { useEffect, useRef } from "react";
import { MapPinOff } from "lucide-react";
import { useI18n } from "@/i18n";
import type { LatLng } from "@/lib/geo";

export const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
/** Street-level zoom for live tracking. */
export const LIVE_ZOOM = 18;

export const MAP_ID =
  process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || "DEMO_MAP_ID";

/** Wraps children in the Maps API provider, or explains what's missing. */
export function MapsGate({ children }: { children: React.ReactNode }) {
  const { t, lang } = useI18n();
  if (!MAPS_KEY) {
    return (
      <div className="grid h-full w-full place-items-center bg-[#dfe5e2] p-6 text-center text-ink-soft">
        <div className="max-w-xs">
          <MapPinOff aria-hidden className="mx-auto mb-3 size-8" />
          <p>{t("live.mapsMissing")}</p>
        </div>
      </div>
    );
  }
  return (
    <APIProvider apiKey={MAPS_KEY} language={lang} region="BD">
      {children}
    </APIProvider>
  );
}

/** Imperative google.maps.Polyline bound to the current map. */
export function Polyline({
  path,
  color,
  weight,
  opacity = 1,
  zIndex,
}: {
  path: LatLng[];
  color: string;
  weight: number;
  opacity?: number;
  zIndex?: number;
}) {
  const map = useMap();
  const line = useRef<google.maps.Polyline | null>(null);

  useEffect(() => {
    if (!map) return;
    line.current = new google.maps.Polyline({
      map,
      strokeColor: color,
      strokeWeight: weight,
      strokeOpacity: opacity,
      zIndex,
      clickable: false,
    });
    return () => {
      line.current?.setMap(null);
      line.current = null;
    };
  }, [map, color, weight, opacity, zIndex]);

  useEffect(() => {
    line.current?.setPath(path);
  }, [path, map]);

  return null;
}

export function TrafficLayer() {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    const layer = new google.maps.TrafficLayer();
    layer.setMap(map);
    return () => layer.setMap(null);
  }, [map]);
  return null;
}

/** Fits the map to a set of points once they are available. */
export function FitBounds({ points, padding = 48 }: { points: LatLng[]; padding?: number }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    if (!map || done.current || points.length === 0) return;
    if (points.length === 1) {
      map.setCenter(points[0]);
      map.setZoom(16);
    } else {
      const b = new google.maps.LatLngBounds();
      points.forEach((p) => b.extend(p));
      map.fitBounds(b, padding);
    }
    done.current = true;
  }, [map, points, padding]);
  return null;
}

export type MapTypeId = "roadmap" | "satellite" | "terrain" | "hybrid";
export const MAP_TYPES: MapTypeId[] = ["roadmap", "satellite", "terrain", "hybrid"];
