"use client";

import { useEffect, useState } from "react";

/**
 * Current time for rendering, refreshed every `intervalMs`.
 *
 * Returns null on the server and on the first client render, so markup that
 * depends on the clock (e.g. "Stopped for 3 min") never differs between the
 * server HTML and hydration. The real time arrives right after mount.
 */
export function useNow(intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
