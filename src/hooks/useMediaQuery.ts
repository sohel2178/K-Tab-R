"use client";

import { useSyncExternalStore } from "react";

/** Live result of a CSS media query; false on the server. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Desktop / laptop layout — matches Tailwind's `md` breakpoint. */
export const useIsDesktop = () => useMediaQuery("(min-width: 768px)");
