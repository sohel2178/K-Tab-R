import "server-only";

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/session";
import { adminMessaging } from "@/lib/firebaseAdmin";

/** Subscribe / unsubscribe a web FCM token to the signed-in vehicle's topic (topic = device id). */
export async function changeTopic(req: Request, action: "subscribe" | "unsubscribe") {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  let token = "";
  try {
    token = String((await req.json()).token ?? "");
  } catch {
    /* validated below */
  }
  if (!token || token.length > 4096) return NextResponse.json({ error: "bad_token" }, { status: 400 });

  const messaging = adminMessaging();
  if (!messaging) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  try {
    const res =
      action === "subscribe"
        ? await messaging.subscribeToTopic(token, session.deviceId)
        : await messaging.unsubscribeFromTopic(token, session.deviceId);
    if (res.failureCount > 0) {
      return NextResponse.json({ error: res.errors[0]?.error?.code ?? "failed" }, { status: 400 });
    }
    return NextResponse.json({ ok: true, topic: session.deviceId });
  } catch (e) {
    console.error(`FCM ${action} failed`, e);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }
}
