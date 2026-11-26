"use client";

/*
 * Web push, mirroring the Android app:
 *   login  → subscribe this device to the vehicle's FCM topic (topic = device id)
 *   logout → unsubscribe
 * The backend sends data messages { type, sender, title, message } to that topic.
 *
 * Browsers can't join topics themselves, so the token is handed to our own
 * server (/api/push/subscribe), which subscribes it with Firebase Admin.
 */

import { deleteToken, getMessaging, getToken, isSupported, onMessage, type Messaging } from "firebase/messaging";
import { firebaseApp } from "./firebase";
import { isIOS, isStandalone } from "./platform";

export type PushStatus = "on" | "off" | "blocked" | "needs-install" | "unsupported" | "not-configured";

const SW_URL = "/firebase-messaging-sw.js";
const SW_SCOPE = "/firebase-cloud-messaging-push-scope";
const STORE = "sultanr.push"; // { token, deviceId }
const OPT_OUT = "sultanr.pushOff"; // user turned notifications off in Settings

interface Saved {
  token: string;
  deviceId: string;
}

class PushError extends Error {}

const read = (): Saved | null => {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "null") as Saved | null;
  } catch {
    return null;
  }
};
const write = (s: Saved) => localStorage.setItem(STORE, JSON.stringify(s));
const clear = () => localStorage.removeItem(STORE);

async function messaging(): Promise<Messaging | null> {
  if (!(await isSupported().catch(() => false))) return null;
  return getMessaging(firebaseApp());
}

/** Can this browser receive push at all, right now? */
export async function pushSupport(): Promise<"ok" | "unsupported" | "needs-install"> {
  if (typeof window === "undefined") return "unsupported";
  // iPhone/iPad only allow web push for apps added to the Home Screen.
  if (isIOS() && !isStandalone()) return "needs-install";
  if (!("Notification" in window) || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return "unsupported";
  }
  return (await isSupported().catch(() => false)) ? "ok" : "unsupported";
}

/** Fast status from permission + local state, without network. */
export async function currentPushStatus(deviceId: string): Promise<PushStatus> {
  const support = await pushSupport();
  if (support !== "ok") return support;
  if (Notification.permission === "denied") return "blocked";
  const saved = read();
  if (Notification.permission === "granted" && saved?.deviceId === deviceId && !localStorage.getItem(OPT_OUT)) {
    return "on";
  }
  return "off";
}

async function tellServer(action: "subscribe" | "unsubscribe", token: string) {
  const res = await fetch(`/api/push/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new PushError(body.error ?? `http_${res.status}`);
  }
}

function registration() {
  return navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
}

/**
 * Subscribe this browser to the vehicle's topic, if permission is already
 * granted. Runs on every app start (tokens rotate) — Android's subscribe-on-login.
 */
export async function syncPush(deviceId: string): Promise<PushStatus> {
  const support = await pushSupport();
  if (support !== "ok") return support;
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted" || localStorage.getItem(OPT_OUT)) return "off";

  const m = await messaging();
  if (!m) return "unsupported";
  const reg = await registration();

  // A different vehicle signed in on this browser: drop the old token (and its topic).
  const saved = read();
  if (saved && saved.deviceId !== deviceId) {
    await deleteToken(m).catch(() => {});
    clear();
  }

  const token = await getToken(m, {
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: reg,
  });
  if (!token) return "off";

  try {
    await tellServer("subscribe", token);
  } catch (e) {
    if (e instanceof PushError && e.message === "not_configured") return "not-configured";
    throw e;
  }
  write({ token, deviceId });
  return "on";
}

/** User tapped "Turn on". Must run inside the tap handler (iOS requirement). */
export async function enablePush(deviceId: string): Promise<PushStatus> {
  const support = await pushSupport();
  if (support !== "ok") return support;
  localStorage.removeItem(OPT_OUT);
  const permission = await Notification.requestPermission();
  if (permission === "denied") return "blocked";
  if (permission !== "granted") return "off";
  return syncPush(deviceId);
}

/**
 * Leave the vehicle's topic and drop the token.
 * `remember` = the user chose to turn notifications off (kept across sign-ins).
 */
export async function disablePush(remember: boolean): Promise<void> {
  if (remember) localStorage.setItem(OPT_OUT, "1");
  const saved = read();
  if (saved) await tellServer("unsubscribe", saved.token).catch(() => {});
  const m = await messaging().catch(() => null);
  if (m) await deleteToken(m).catch(() => {});
  clear();
}

/**
 * While the app is open, show incoming messages as system notifications too,
 * like the Android app does.
 */
export async function listenForeground(): Promise<() => void> {
  const m = await messaging().catch(() => null);
  if (!m) return () => {};
  return onMessage(m, async (payload) => {
    const d = payload.data ?? {};
    const title = payload.notification?.title ?? d.title ?? "SultanR";
    const body = payload.notification?.body ?? d.message ?? d.body ?? "";
    const daily = d.type === "daily_summary";
    const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE);
    await reg?.showNotification(title, {
      body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: daily ? "daily-summary" : undefined,
      requireInteraction: daily,
      data: { url: daily ? "/reports/daily" : "/alerts" },
    });
  });
}
