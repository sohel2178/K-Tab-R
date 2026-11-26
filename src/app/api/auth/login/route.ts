import { NextResponse } from "next/server";
import { upstream } from "@/lib/upstream";
import { SESSION_COOKIE, sessionCookieOptions, signSession } from "@/lib/session";
import type { Device } from "@/types/models";

export async function POST(req: Request) {
  let code = "";
  let password = "";
  try {
    const body = await req.json();
    code = String(body.code ?? "").trim();
    password = String(body.password ?? "");
  } catch {
    /* fall through to validation */
  }
  if (!code || !password) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  let res: Response;
  try {
    res = await upstream("/devices/login", {
      method: "POST",
      body: JSON.stringify({ code, password }),
    });
  } catch {
    return NextResponse.json({ error: "unreachable" }, { status: 502 });
  }

  const text = await res.text();
  let device: Device | null = null;
  try {
    device = text ? (JSON.parse(text) as Device) : null;
  } catch {
    device = null;
  }

  if (!res.ok || !device?.id) {
    return NextResponse.json({ error: "not_found" }, { status: 401 });
  }

  const token = await signSession({ deviceId: device.id, vehicleType: device.vehicle_type ?? 0 });
  const out = NextResponse.json(device);
  out.cookies.set(SESSION_COOKIE, token, sessionCookieOptions);
  return out;
}
