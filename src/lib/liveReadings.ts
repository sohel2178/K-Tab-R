"use client";

import { useSyncExternalStore } from "react";

/*
 * Live readings of the tracked vehicle (port of Sultan Tracker's liveSpeed.ts).
 *
 * LiveVehicle eases speed once per GPS leg and writes it here. Values are
 * rounded before listeners are told, so the cluster re-renders only when the
 * displayed number actually changes — not on every animation frame.
 */

interface LiveReadings {
  speed: number | null;
  heading: number | null;
}

let state: LiveReadings = { speed: null, heading: null };
const listeners = new Set<() => void>();

function update(next: LiveReadings) {
  if (state.speed === next.speed && state.heading === next.heading) return;
  state = next;
  listeners.forEach((l) => l());
}

export function setLiveSpeed(speed: number) {
  update({ ...state, speed: Math.max(0, Math.round(speed)) });
}

export function setLiveHeading(heading: number | null) {
  update({
    ...state,
    heading: heading === null || !Number.isFinite(heading) ? null : Math.round(heading) % 360,
  });
}

export function resetLiveReadings() {
  update({ speed: null, heading: null });
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

const getSnapshot = () => state;
const getServerSnapshot = () => state;

/** Eased, rounded speed — null until the marker has published one. */
export function useLiveSpeed(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot).speed;
}
