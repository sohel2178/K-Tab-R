"use client";

import { AdvancedMarker, AdvancedMarkerAnchorPoint, Map, Pin } from "@vis.gl/react-google-maps";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n";
import { FitBounds, MAP_ID, MapsGate, Polyline } from "./map/MapKit";
import { Speedometer } from "./Speedometer";
import { SevenSeg } from "./instruments";
import { bearing, cumulativeDistance, haversine, interpolate, validPoint, type LatLng } from "@/lib/geo";
import { vehicleIcon } from "@/lib/vehicle";
import { useIsDesktop } from "@/hooks/useMediaQuery";
import type { PlaybackLocation } from "@/types/models";

const SPEEDS = [1, 2, 4, 8, 16];
const SEGMENT_MS = 600; // same pacing as TripAnimActivity

function fmtLocDate(l: PlaybackLocation | undefined) {
  const d = l?.date;
  if (!d) return { date: "–", time: "–" };
  const p = (n: number) => String(n).padStart(2, "0");
  const h12 = d.hour % 12 === 0 ? 12 : d.hour % 12;
  return {
    date: `${p(d.day)}-${p(d.month + 1)}-${d.year}`,
    time: `${p(h12)}:${p(d.minute)}:${p(d.second)} ${d.hour >= 12 ? "PM" : "AM"}`,
  };
}

export function RoutePlayback({ locations, vehicleType }: { locations: PlaybackLocation[]; vehicleType?: number }) {
  const { t, n } = useI18n();

  const stops = useMemo(() => locations.filter((l) => validPoint(l.geo)), [locations]);
  const points = useMemo<LatLng[]>(() => stops.map((l) => ({ lat: l.geo.lat, lng: l.geo.lng })), [stops]);
  const cum = useMemo(() => cumulativeDistance(points), [points]);
  const last = Math.max(0, points.length - 1);

  const isDesktop = useIsDesktop();
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const raf = useRef<number | null>(null);
  const progressRef = useRef(0);
  progressRef.current = progress;

  useEffect(() => {
    if (!playing) return;
    let prev = performance.now();
    const mult = SPEEDS[speedIdx];
    const frame = (now: number) => {
      const dt = now - prev;
      prev = now;
      const next = Math.min(last, progressRef.current + dt / (SEGMENT_MS / mult));
      setProgress(next);
      if (next >= last) {
        setPlaying(false);
        return;
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    };
  }, [playing, speedIdx, last]);

  if (points.length === 0) {
    return (
      <div className="grid flex-1 place-items-center p-8 text-center text-ink-soft">
        <p>{t("playback.empty")}</p>
      </div>
    );
  }

  const i = Math.min(last, Math.floor(progress));
  const j = Math.min(last, i + 1);
  const frac = progress - i;
  const pos = interpolate(points[i], points[j], frac);
  const heading = i === j ? (i > 0 ? bearing(points[i - 1], points[i]) : 0) : bearing(points[i], points[j]);
  const travelledM = cum[i] + haversine(points[i], pos);
  const speed = (stops[i].geo.speed ?? 0) + ((stops[j].geo.speed ?? 0) - (stops[i].geo.speed ?? 0)) * frac;
  const when = fmtLocDate(stops[i]);
  const travelled = [...points.slice(0, i + 1), pos];

  function togglePlay() {
    if (!playing && progress >= last) setProgress(0);
    setPlaying((p) => !p);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <section className="relative h-[42dvh] shrink-0 md:order-2 md:h-auto md:flex-1" aria-label="Map">
        <MapsGate>
          <Map
            defaultCenter={points[0]}
            defaultZoom={14}
            mapId={MAP_ID}
            gestureHandling="greedy"
            disableDefaultUI
            zoomControl={isDesktop}
            clickableIcons={false}
            className="h-full w-full"
          >
            <FitBounds points={points} />
            <Polyline path={points} color="#555555" weight={5} opacity={0.55} zIndex={1} />
            <Polyline path={travelled} color="#2563eb" weight={6} zIndex={2} />
            <AdvancedMarker position={points[0]} title={t("playback.start")} zIndex={3}>
              <Pin background="#3fb950" borderColor="#1b252d" glyphColor="#1b252d" />
            </AdvancedMarker>
            <AdvancedMarker position={points[last]} title={t("playback.end")} zIndex={3}>
              <Pin background="#e5484d" borderColor="#1b252d" glyphColor="#1b252d" />
            </AdvancedMarker>
            <AdvancedMarker position={pos} anchorPoint={AdvancedMarkerAnchorPoint.CENTER} zIndex={10}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={vehicleIcon(vehicleType, true)}
                alt=""
                width={40}
                height={40}
                style={{ transform: `rotate(${heading}deg)` }}
                className="drop-shadow-[0_2px_3px_rgb(0_0_0/0.35)]"
              />
            </AdvancedMarker>
          </Map>
        </MapsGate>
      </section>

      <aside className="flex flex-col gap-5 bg-asphalt px-5 py-4 text-dash md:order-1 md:w-[340px] md:overflow-y-auto md:py-5">
        <div className="flex flex-col items-center">
          <div className="w-full max-w-[200px] md:max-w-[240px]">
            <Speedometer value={speed} label={t("common.kmh", { n: Math.round(speed) })} />
          </div>
          <p className="-mt-1 flex items-baseline gap-2 text-saffron">
            <SevenSeg value={speed} digits={3} className="text-[34px] font-bold" />
            <span className="text-cap text-dash-dim">{t("live.speed")}</span>
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <div>
            <dt className="text-[12px] text-dash-dim">{t("common.date")}</dt>
            <dd>{when.date}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-dash-dim">{t("common.time")}</dt>
            <dd>{when.time}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-dash-dim">{t("playback.travelled")}</dt>
            <dd>{t("common.km", { n: n(travelledM / 1000, 2) })}</dd>
          </div>
          <div>
            <dt className="text-[12px] text-dash-dim">{t("playback.total")}</dt>
            <dd>{t("common.km", { n: n(cum[last] / 1000, 2) })}</dd>
          </div>
        </dl>

        {/* Controls come first on phones so they stay above the tab bar */}
        <div className="order-first md:order-none">
          <label htmlFor="seek" className="sr-only">
            {t("playback.seek")}
          </label>
          <input
            id="seek"
            type="range"
            min={0}
            max={1000}
            value={last ? Math.round((progress / last) * 1000) : 0}
            onChange={(e) => setProgress((Number(e.target.value) / 1000) * last)}
            className="w-full accent-saffron"
          />
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-saffron font-semibold text-asphalt"
            >
              {playing ? <Pause aria-hidden className="size-5" /> : <Play aria-hidden className="size-5" />}
              {playing ? t("playback.pause") : t("playback.play")}
            </button>
            <button
              type="button"
              onClick={() => {
                setProgress(0);
                setPlaying(true);
              }}
              aria-label={t("playback.restart")}
              className="grid size-11 place-items-center rounded-md border border-asphalt-line"
            >
              <RotateCcw className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setSpeedIdx((s) => (s + 1) % SPEEDS.length)}
              aria-label={`${t("playback.speed")}: ${SPEEDS[speedIdx]}×`}
              className="h-11 min-w-14 rounded-md border border-asphalt-line px-3 font-semibold tabular-nums"
            >
              {SPEEDS[speedIdx]}×
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
