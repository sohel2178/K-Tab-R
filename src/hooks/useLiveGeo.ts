"use client";

import { useEffect, useState } from "react";
import { firebaseConfigured, subscribeGeo } from "@/lib/firebase";
import type { Geo } from "@/types/models";

export type LiveStatus = "live" | "static" | "error";

/**
 * Latest devices/{id}/geo packet. Updates once per packet — all per-frame
 * motion happens imperatively in <LiveVehicle>.
 */
export function useLiveGeo(deviceId: string, initial: Geo | undefined) {
  const [geo, setGeo] = useState<Geo | undefined>(initial);
  const [status, setStatus] = useState<LiveStatus>(firebaseConfigured ? "live" : "static");

  useEffect(() => {
    return subscribeGeo(deviceId, setGeo, () => setStatus("error"));
  }, [deviceId]);

  return { geo, status };
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}
