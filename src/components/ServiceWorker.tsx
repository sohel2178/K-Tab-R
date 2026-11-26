"use client";

import { useEffect } from "react";

/**
 * Production: registers the Serwist worker (offline shell, installable PWA).
 *
 * Development: removes any worker left over from a production run on the same
 * origin. Dev chunk URLs are not content-hashed, so a cached worker would keep
 * serving the previous version of the code and cause hydration mismatches.
 */
export function ServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
      return;
    }

    void (async () => {
      // Only the offline worker (/sw.js); the push worker has its own scope and stays.
      const regs = (await navigator.serviceWorker.getRegistrations()).filter((r) =>
        (r.active ?? r.waiting ?? r.installing)?.scriptURL.endsWith("/sw.js"),
      );
      if (regs.length === 0) return;
      await Promise.all(regs.map((r) => r.unregister()));
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      // This page was served through the old worker; load it once more, fresh.
      // No loop: after unregistering, the next load finds no registrations.
      window.location.reload();
    })();
  }, []);

  return null;
}
