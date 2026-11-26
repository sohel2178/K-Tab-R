import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import withSerwistInit from "@serwist/next";
import { randomUUID } from "node:crypto";
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const revision = randomUUID();

const withSerwist = withSerwistInit({
  swSrc: "src/app/sw.ts",
  swDest: "public/sw.js",
  cacheOnNavigation: true,
  register: false, // registered by <ServiceWorker />
  additionalPrecacheEntries: [{ url: "/offline", revision }],
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
};

/*
 * Dev-only kill switch for the service worker.
 *
 * A worker installed by a production run on the same origin caches
 * /_next/static JS cache-first. Dev chunk names are not content-hashed, so it
 * would keep serving old code (hydration mismatches) — and app code can't fix
 * that, because the fix would itself be served from the stale cache.
 *
 * Browsers re-check /sw.js on every navigation, bypassing caches. Serving a
 * worker that wipes all caches, unregisters itself and reloads open tabs
 * cleans up any affected browser automatically. `next build` overwrites this
 * file with the real Serwist worker.
 */
const KILL_SWITCH_SW = `// Development kill switch — replaced by the real worker on \`next build\`.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) await caches.delete(key);
    await self.registration.unregister();
    for (const client of await self.clients.matchAll({ type: "window" })) client.navigate(client.url);
  })());
});
`;

function installDevKillSwitch() {
  const pub = join(process.cwd(), "public");
  try {
    for (const f of readdirSync(pub)) {
      if (/^swe-worker-.*\.js$/.test(f) || f === "sw.js.map") rmSync(join(pub, f), { force: true });
    }
    writeFileSync(join(pub, "sw.js"), KILL_SWITCH_SW);
  } catch {
    /* public/ missing or read-only: nothing to clean */
  }
}

export default function config(phase: string): NextConfig {
  if (phase === PHASE_DEVELOPMENT_SERVER) installDevKillSwitch();
  return withSerwist(nextConfig);
}
