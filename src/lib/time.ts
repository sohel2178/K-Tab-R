import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export const TZ = "Asia/Dhaka";

/** "YYYY-MM-DD" for today in Dhaka. */
export function todayKey(): string {
  return formatInTimeZone(new Date(), TZ, "yyyy-MM-dd");
}

export function isDateKey(v: string | null | undefined): v is string {
  return !!v && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

/** Split a "YYYY-MM-DD" key into the 0-based-month parts the API expects. */
export function dateKeyParts(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
}

export function shiftDateKey(key: string, days: number): string {
  const { year, month, day } = dateKeyParts(key);
  const dt = new Date(Date.UTC(year, month, day + days));
  return dt.toISOString().slice(0, 10);
}

/** Instant for a Dhaka wall-clock time. */
export function dhakaInstant(key: string, hh = 0, mm = 0, ss = 0): Date {
  const pad = (n: number) => String(n).padStart(2, "0");
  return fromZonedTime(`${key}T${pad(hh)}:${pad(mm)}:${pad(ss)}`, TZ);
}

/**
 * Gson's default java.util.Date format, in Dhaka wall time — what the Android
 * app sends for /locations/start-end.
 */
export function gsonDate(key: string, hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return formatInTimeZone(dhakaInstant(key, h, m, 0), TZ, "MMM d, yyyy h:mm:ss a");
}

/** UTC ISO with milliseconds — what the Android app sends for range reports. */
export function isoUtc(d: Date): string {
  return d.toISOString();
}

export function fmtDhaka(iso: string | undefined | null, pattern: string): string {
  if (!iso) return "–";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "–";
  return formatInTimeZone(d, TZ, pattern);
}

/** "HH:mm" (24h) → "h:mm a". "-" passes through. */
export function hhmmTo12(v: string | undefined): string {
  if (!v || !v.includes(":")) return v ?? "–";
  const [h, m] = v.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

/** Seconds → {h, m, s}. */
export function splitSeconds(total: number) {
  const t = Math.max(0, Math.floor(total || 0));
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

/** Seconds since the vehicle last reported activity. */
export function secondsSince(iso: string | undefined, now: number = Date.now()): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return null;
  return Math.max(0, Math.floor((now - t) / 1000));
}
