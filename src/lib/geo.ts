import type { Geo } from "@/types/models";

export type LatLng = { lat: number; lng: number };

const R = 6371000; // metres, same as MyMapUtils

export function haversine(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function interpolate(a: LatLng, b: LatLng, t: number): LatLng {
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}

export function bearing(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const dLng = toRad(b.lng - a.lng);
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function validPoint(g: Pick<Geo, "lat" | "lng"> | undefined | null): g is LatLng {
  return !!g && Number.isFinite(g.lat) && Number.isFinite(g.lng) && g.lat !== 0 && g.lng !== 0;
}

/** Cumulative distance in metres at each index. */
export function cumulativeDistance(points: LatLng[]): number[] {
  const out = new Array<number>(points.length).fill(0);
  for (let i = 1; i < points.length; i++) out[i] = out[i - 1] + haversine(points[i - 1], points[i]);
  return out;
}

export function directionsUrl(to: LatLng) {
  return `https://www.google.com/maps/dir/?api=1&destination=${to.lat},${to.lng}`;
}

export function streetViewUrl(at: LatLng) {
  return `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${at.lat},${at.lng}`;
}

export function pinUrl(at: LatLng) {
  return `https://www.google.com/maps/search/?api=1&query=${at.lat},${at.lng}`;
}

/** Device time of a packet in ms (devicetime, else update_time), or 0 if unknown. */
export function geoTime(g: Pick<Geo, "devicetime" | "update_time"> | null | undefined): number {
  const t = Date.parse(g?.devicetime || g?.update_time || "");
  return Number.isNaN(t) ? 0 : t;
}

/** Insert a packet in device-time order, dropping exact duplicate timestamps. */
export function insertGeoSorted(queue: Geo[], geo: Geo) {
  const t = geoTime(geo);
  if (t === 0) {
    queue.push(geo);
    return;
  }
  if (queue.some((q) => geoTime(q) === t)) return;
  let i = 0;
  while (i < queue.length && geoTime(queue[i]) <= t) i++;
  queue.splice(i, 0, geo);
}
