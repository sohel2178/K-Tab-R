"use client";

import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getDatabase, onValue, ref, type Database } from "firebase/database";
import type { Geo } from "@/types/models";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** The single Firebase web app (Realtime Database + Cloud Messaging). */
export function firebaseApp(): FirebaseApp {
  return getApps()[0] ?? initializeApp(config);
}

// The Realtime Database only needs its URL when its rules allow public reads (as the Android app relies on).
export const firebaseConfigured = Boolean(config.databaseURL);

let db: Database | null = null;

function database(): Database | null {
  if (!firebaseConfigured) return null;
  if (db) return db;
  db = getDatabase(firebaseApp());
  return db;
}

/** Subscribe to devices/{deviceId}/geo — the same node MapActivity listens to. */
export function subscribeGeo(
  deviceId: string,
  onGeo: (geo: Geo) => void,
  onError?: (e: Error) => void,
): () => void {
  const d = database();
  if (!d) return () => {};
  return onValue(
    ref(d, `devices/${deviceId}/geo`),
    (snap) => {
      const v = snap.val() as Geo | null;
      if (v) onGeo(v);
    },
    (e) => onError?.(e),
  );
}
