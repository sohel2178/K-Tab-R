"use client";

/*
 * Live vehicle marker + trail, driven imperatively (port of Sultan Tracker's
 * AnimatedVehicleMarker). React renders nothing here: the marker, trail and
 * camera move on requestAnimationFrame without re-rendering the page.
 *
 *  - Linear tween between GPS packets (Android ValueAnimator + LinearInterpolator)
 *  - Leg duration: 2 s in real-time mode, else 10 s; with a backlog of N > 1
 *    packets each leg takes base / N (never under 250 ms)
 *  - Packets arriving mid-leg are queued in device-time order; stale ones skipped
 *  - Trail grows by appending points (throttled to 100 ms), never re-set
 *  - Follow uses moveCamera every frame on a vector map (no panTo easing)
 *  - Speed eases (ease-out cubic) over the leg and publishes rounded values
 */

import { useMap, useMapsLibrary } from "@vis.gl/react-google-maps";
import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/hooks/useLiveGeo";
import { LIVE_ZOOM } from "./MapKit";
import {
  bearing as bearingOf,
  geoTime,
  haversine,
  insertGeoSorted,
  interpolate,
  validPoint,
  type LatLng,
} from "@/lib/geo";
import { resetLiveReadings, setLiveHeading, setLiveSpeed } from "@/lib/liveReadings";
import { isOn, vehicleIcon } from "@/lib/vehicle";
import type { Geo } from "@/types/models";

const REAL_TIME_DURATION = 2_000;
const DEFAULT_DURATION = 10_000;
const MIN_DURATION = 250;
const PATH_UPDATE_INTERVAL = 100;
const MIN_BEARING_DISTANCE = 3; // metres
const EPSILON = 1e-7;

interface Options {
  realTime: boolean;
  follow: boolean;
  reduced: boolean;
  vehicleType?: number;
  onUserPan?: () => void;
}

interface Engine {
  push(geo: Geo): void;
  position(): LatLng | null;
  refreshLook(): void;
  destroy(): void;
}

const same = (a: LatLng, b: LatLng) => Math.abs(a.lat - b.lat) < EPSILON && Math.abs(a.lng - b.lng) < EPSILON;

function createEngine(
  map: google.maps.Map,
  markerLib: google.maps.MarkerLibrary,
  opts: { current: Options },
  start: Geo | undefined,
): Engine {
  /* ---- Marker element ------------------------------------------------- */
  const el = document.createElement("div");
  el.style.cssText = "width:44px;height:44px;pointer-events:none";
  const img = document.createElement("img");
  img.alt = "";
  img.width = 44;
  img.height = 44;
  img.draggable = false;
  img.style.cssText =
    "display:block;width:44px;height:44px;transform-origin:center center;will-change:transform;" +
    "filter:drop-shadow(0 2px 3px rgb(0 0 0 / 0.35))";
  el.appendChild(img);

  let acc = isOn(start?.acc);
  let heading = 0;

  const applyLook = () => {
    // Bearing is relative to north; compensate for a rotated map.
    const mapHeading = map.getHeading() ?? 0;
    img.style.transform = `rotate(${heading - mapHeading}deg)`;
    const src = vehicleIcon(opts.current.vehicleType, acc);
    if (img.getAttribute("src") !== src) img.src = src;
  };
  applyLook();

  let pos: LatLng | null = validPoint(start) ? { lat: start.lat, lng: start.lng } : null;

  const marker = new markerLib.AdvancedMarkerElement({ map, content: el, zIndex: 10 });
  marker.anchorLeft = "-50%";
  marker.anchorTop = "-50%";
  if (pos) marker.position = pos;

  /* ---- Trail ------------------------------------------------------------ */
  const trail = new google.maps.Polyline({
    map,
    path: pos ? [pos] : [],
    strokeColor: "#2563eb",
    strokeWeight: 6,
    strokeOpacity: 0.9,
    clickable: false,
    zIndex: 2,
  });
  let lastPathAt = 0;
  const updatePath = (p: LatLng, force = false) => {
    const now = performance.now();
    if (!force && now - lastPathAt < PATH_UPDATE_INTERVAL) return;
    lastPathAt = now;
    const path = trail.getPath();
    const n = path.getLength();
    const last = n > 0 ? path.getAt(n - 1) : null;
    if (last && Math.abs(last.lat() - p.lat) < EPSILON && Math.abs(last.lng() - p.lng) < EPSILON) return;
    path.push(new google.maps.LatLng(p.lat, p.lng));
  };

  /* ---- Speed ------------------------------------------------------------ */
  let shownSpeed = Math.max(0, Number(start?.speed) || 0);
  let speedRaf: number | null = null;
  setLiveSpeed(shownSpeed);

  const easeSpeed = (target: unknown, duration: number) => {
    const to = Math.max(0, Number(target) || 0);
    const from = shownSpeed;
    if (speedRaf !== null) cancelAnimationFrame(speedRaf);
    speedRaf = null;
    if (opts.current.reduced || Math.round(from) === Math.round(to)) {
      shownSpeed = to;
      setLiveSpeed(to);
      return;
    }
    const t0 = performance.now();
    const total = Math.max(1, duration);
    const step = (now: number) => {
      const k = Math.min(Math.max(now - t0, 0) / total, 1);
      const eased = 1 - Math.pow(1 - k, 3);
      shownSpeed = from + (to - from) * eased;
      setLiveSpeed(shownSpeed);
      speedRaf = k < 1 ? requestAnimationFrame(step) : null;
    };
    speedRaf = requestAnimationFrame(step);
  };

  /* ---- Legs ------------------------------------------------------------- */
  let lastGeo: Geo | null = pos ? (start ?? null) : null;
  const pending: Geo[] = [];
  let animating = false;
  let raf: number | null = null;

  const baseDuration = () => (opts.current.realTime ? REAL_TIME_DURATION : DEFAULT_DURATION);

  const playNext = () => {
    const done = geoTime(lastGeo);
    while (pending.length > 0) {
      const q = pending.shift()!;
      const qt = geoTime(q);
      // Only packets newer than the last completed one.
      if (!(qt === 0 || done === 0 || qt > done)) continue;
      if (pos && same(pos, q)) {
        lastGeo = q;
        continue;
      }
      animateTo(q);
      return;
    }
  };

  const finishLeg = (g: Geo, to: LatLng) => {
    pos = to;
    marker.position = to;
    updatePath(to, true);
    if (opts.current.follow) map.moveCamera({ center: to });
    lastGeo = g;
    animating = false;
    raf = null;
    playNext();
  };

  const animateTo = (g: Geo) => {
    const to = { lat: g.lat, lng: g.lng };
    const from = pos ?? to;

    // Face the direction of travel; ignore jitter-sized moves.
    if (haversine(from, to) >= MIN_BEARING_DISTANCE) {
      heading = bearingOf(from, to);
      setLiveHeading(heading);
    }
    acc = isOn(g.acc);
    applyLook();

    const base = baseDuration();
    const backlog = pending.length;
    const duration = Math.max(MIN_DURATION, backlog > 1 ? Math.floor(base / backlog) : base);

    easeSpeed(g.speed, duration);

    if (opts.current.reduced) {
      finishLeg(g, to);
      return;
    }

    animating = true;
    const t0 = performance.now();
    const frame = (now: number) => {
      const k = Math.min(Math.max(now - t0, 0) / duration, 1);
      if (k >= 1) {
        finishLeg(g, to);
        return;
      }
      const c = interpolate(from, to, k); // linear, no easing
      pos = c;
      marker.position = c;
      updatePath(c);
      if (opts.current.follow) map.moveCamera({ center: c });
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  };

  /* ---- Map listeners ------------------------------------------------------ */
  const headingListener = map.addListener("heading_changed", applyLook);
  const dragListener = map.addListener("dragstart", () => opts.current.onUserPan?.());

  return {
    push(g) {
      if (!validPoint(g)) return;
      const p = { lat: g.lat, lng: g.lng };

      if (!pos || !lastGeo) {
        pos = p;
        lastGeo = g;
        acc = isOn(g.acc);
        applyLook();
        marker.position = p;
        updatePath(p, true);
        easeSpeed(g.speed, baseDuration());
        if (opts.current.follow) {
          map.panTo(p);
          map.setZoom(Math.max(map.getZoom() ?? 0, LIVE_ZOOM));
        }
        return;
      }

      if (same(pos, p)) {
        // Position unchanged: commit the packet; speed can still change.
        lastGeo = g;
        if (!animating) {
          acc = isOn(g.acc);
          applyLook();
          easeSpeed(g.speed, baseDuration());
        }
        return;
      }

      if (animating) {
        insertGeoSorted(pending, g);
        return;
      }

      animateTo(g);
    },
    position: () => pos,
    refreshLook: applyLook,
    destroy() {
      if (raf !== null) cancelAnimationFrame(raf);
      if (speedRaf !== null) cancelAnimationFrame(speedRaf);
      headingListener.remove();
      dragListener.remove();
      marker.map = null;
      trail.setMap(null);
      pending.length = 0;
    },
  };
}

export function LiveVehicle({
  deviceId,
  vehicleType,
  geo,
  realTime,
  follow,
  onUserPan,
}: {
  deviceId: string;
  vehicleType?: number;
  geo: Geo | undefined;
  realTime: boolean;
  follow: boolean;
  onUserPan?: () => void;
}) {
  const map = useMap();
  const markerLib = useMapsLibrary("marker");
  const reduced = usePrefersReducedMotion();
  const engine = useRef<Engine | null>(null);
  const opts = useRef<Options>({ realTime, follow, reduced, vehicleType, onUserPan });
  const latestGeo = useRef(geo);

  // Toggles are read through refs, so changing them never restarts a leg.
  useEffect(() => {
    opts.current = { realTime, follow, reduced, vehicleType, onUserPan };
  }, [realTime, follow, reduced, vehicleType, onUserPan]);

  // Create once per vehicle, as soon as the map and marker library exist.
  useEffect(() => {
    if (!map || !markerLib) return;
    const e = createEngine(map, markerLib, opts, latestGeo.current);
    engine.current = e;
    return () => {
      e.destroy();
      engine.current = null;
      resetLiveReadings();
    };
  }, [map, markerLib, deviceId]);

  // Feed each Firebase packet in.
  useEffect(() => {
    latestGeo.current = geo;
    if (geo) engine.current?.push(geo);
  }, [geo]);

  // Re-centre when the user turns follow back on.
  useEffect(() => {
    if (!follow || !map) return;
    const p = engine.current?.position();
    if (p) map.panTo(p);
  }, [follow, map]);

  // Vehicle type can arrive after the first render (device refresh).
  useEffect(() => {
    engine.current?.refreshLook();
  }, [vehicleType]);

  return null;
}
