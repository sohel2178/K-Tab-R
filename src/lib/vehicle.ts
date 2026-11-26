import type { Device, Geo, MonthlyData } from "@/types/models";
import { secondsSince } from "./time";

const KINDS: Record<number, string> = {
  2: "bike",
  3: "micro",
  4: "bus",
  5: "truck",
  6: "cng",
  7: "ship",
  8: "tractor",
};

export function vehicleKind(type: number | undefined): string {
  return KINDS[type ?? 0] ?? "car";
}

/** Marker image, same mapping as BaseActivity.getCarBitmap. */
export function vehicleIcon(type: number | undefined, accOn: boolean): string {
  return `/vehicles/${vehicleKind(type)}_${accOn ? "green" : "red"}.png`;
}

export function isOn(v: string | undefined): boolean {
  return (v ?? "").toUpperCase() === "ON";
}

/** Same rule as MyUtil.isRunning: last activity within 30 s. */
export function lastActivity(geo: Geo | undefined): string | undefined {
  return geo?.active_time || geo?.update_time || undefined;
}

export function runningState(
  geo: Geo | undefined,
  now: number = Date.now(),
): { running: boolean; stoppedFor: number | null } {
  const secs = secondsSince(lastActivity(geo), now);
  if (secs === null) return { running: false, stoppedFor: null };
  return { running: secs <= 30, stoppedFor: secs <= 30 ? 0 : secs };
}

/** Port of MyUtil.fuelRequired. Distance in metres, time in seconds. */
export function fuelLitres(
  distanceMetres: number,
  congestionSeconds: number,
  device: Pick<Device, "mileage" | "congestion_consumption">,
): number | null {
  const mileage = device.mileage ?? 0;
  if (!mileage) return null;
  const running = distanceMetres / 1000 / mileage;
  const cc = device.congestion_consumption ?? 0;
  return cc ? running + (congestionSeconds / 3600) * cc : running;
}

export function monthlyFuel(d: MonthlyData, device: Device) {
  return fuelLitres(d.distance, d.congestion_time, device);
}

export const VOLTAGE_KEYS: Record<string, string> = {
  "no power": "voltage.none",
  "extremely low bettery": "voltage.extremelyLow",
  "very extremely low": "voltage.veryExtremelyLow",
  "low bettery": "voltage.low",
  "medium bettery": "voltage.medium",
  "high bettery": "voltage.high",
  "very high bettery": "voltage.veryHigh",
};
