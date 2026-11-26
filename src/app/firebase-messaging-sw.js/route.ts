/*
 * Firebase Cloud Messaging service worker, served as /firebase-messaging-sw.js.
 *
 * It's a route (not a file in public/) so the web config comes from
 * NEXT_PUBLIC_FIREBASE_* instead of being hard-coded. It is registered under
 * its own scope (/firebase-cloud-messaging-push-scope), separate from the
 * offline worker at /sw.js.
 *
 * Mirrors the Android MyFirebaseService: the backend sends data messages
 * { type, sender, title, message } to the vehicle's topic; "daily_summary"
 * is shown prominently, everything else as a normal notification.
 */

const FIREBASE_VERSION = "13.4.0"; // keep in step with the "firebase" package

export const dynamic = "force-static";

export function GET() {
  const config = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  const js = `/* SultanR push worker */
importScripts("https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/firebase-messaging-compat.js");

firebase.initializeApp(${JSON.stringify(config)});
const messaging = firebase.messaging();

function targetUrl(type) {
  return type === "daily_summary" ? "/reports/daily" : "/alerts";
}

messaging.onBackgroundMessage((payload) => {
  // A "notification" block is displayed by FCM itself; only render data messages.
  if (payload.notification) return;
  const d = payload.data || {};
  const daily = d.type === "daily_summary";
  return self.registration.showNotification(d.title || "SultanR", {
    body: d.message || d.body || "",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: daily ? "daily-summary" : undefined,
    requireInteraction: daily,
    data: { url: targetUrl(d.type) },
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const fcmLink = event.notification.data && event.notification.data.FCM_MSG &&
    event.notification.data.FCM_MSG.data && targetUrl(event.notification.data.FCM_MSG.data.type);
  const path = (event.notification.data && event.notification.data.url) || fcmLink || "/alerts";
  const url = new URL(path, self.location.origin).href;
  event.waitUntil((async () => {
    const wins = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const w of wins) {
      if (new URL(w.url).origin === self.location.origin) {
        await w.focus();
        return w.navigate ? w.navigate(url) : undefined;
      }
    }
    return clients.openWindow(url);
  })());
});
`;

  return new Response(js, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
