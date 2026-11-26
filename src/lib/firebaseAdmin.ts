import "server-only";

import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getMessaging, type Messaging } from "firebase-admin/messaging";

/**
 * Firebase Admin, used only to subscribe web push tokens to the vehicle's FCM
 * topic (browsers can't do that themselves). Reads FIREBASE_SERVICE_ACCOUNT:
 * the service-account JSON, base64-encoded (raw JSON is accepted too).
 * Returns null when it isn't configured.
 */
let app: App | null = null;

function readServiceAccount(): Record<string, string> | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!raw) return null;
  try {
    const json = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    return JSON.parse(json) as Record<string, string>;
  } catch {
    console.error("FIREBASE_SERVICE_ACCOUNT is not valid JSON or base64-encoded JSON");
    return null;
  }
}

export function adminMessaging(): Messaging | null {
  if (!app) {
    const existing = getApps().find((a) => a.name === "sultanr-admin");
    if (existing) {
      app = existing;
    } else {
      const sa = readServiceAccount();
      if (!sa) return null;
      app = initializeApp({ credential: cert(sa) }, "sultanr-admin");
    }
  }
  return getMessaging(app);
}
