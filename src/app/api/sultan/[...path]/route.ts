import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { upstream } from "@/lib/upstream";
import { SESSION_COOKIE, verifySession, type Session } from "@/lib/session";
import type { Alert } from "@/types/models";

type Ctx = { params: Promise<{ path: string[] }> };

const LOCATION_REPORTS = new Set([
  "daily-report",
  "daily-locations",
  "hourly-locations",
  "start-end",
  "range-locations-report",
  "monthly",
  "speed-report",
]);

const forbidden = () => NextResponse.json({ error: "forbidden" }, { status: 403 });

async function session(): Promise<Session | null> {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

async function relay(res: Response) {
  // Upstream rejected the credentials: treat as signed out (Android logs out here too).
  if (res.status === 401 || res.status === 403) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = await res.arrayBuffer();
  return new NextResponse(body.byteLength ? body : null, {
    status: res.status,
    headers: { "Content-Type": res.headers.get("Content-Type") ?? "application/json" },
  });
}

/** Alert ids that belong to the signed-in vehicle. */
async function ownAlertIds(deviceId: string): Promise<Set<string>> {
  const res = await upstream(`/alerts/device_alerts/${encodeURIComponent(deviceId)}`);
  if (!res.ok) return new Set();
  const list = (await res.json()) as Alert[];
  return new Set(list.map((a) => a._id));
}

async function handle(req: Request, ctx: Ctx, method: "GET" | "POST" | "PUT" | "DELETE") {
  const s = await session();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parts = (await ctx.params).path;
  const path = parts.map(encodeURIComponent).join("/");
  const [a, b, c] = parts;
  const own = (id: string | undefined) => id === s.deviceId;

  try {
    // GET devices/:id/current_device
    if (method === "GET" && a === "devices" && c === "current_device" && parts.length === 3) {
      if (!own(b)) return forbidden();
      return relay(await upstream(`/${path}`));
    }

    // PUT devices/:id/update-boundary
    if (method === "PUT" && a === "devices" && c === "update-boundary" && parts.length === 3) {
      if (!own(b)) return forbidden();
      const body = await req.json();
      const boundary = {
        lat: Number(body.lat),
        lng: Number(body.lng),
        radius: Math.round(Number(body.radius)),
        active: Boolean(body.active),
      };
      return relay(await upstream(`/${path}`, { method: "PUT", body: JSON.stringify(boundary) }));
    }

    // POST locations/<report>
    if (method === "POST" && a === "locations" && b && LOCATION_REPORTS.has(b) && parts.length === 2) {
      const body = await req.json();
      const id = b === "speed-report" ? body.id : body.device_id;
      if (!own(id)) return forbidden();
      return relay(await upstream(`/${path}`, { method: "POST", body: JSON.stringify(body) }));
    }

    // GET alerts/device_alerts/:id
    if (method === "GET" && a === "alerts" && b === "device_alerts" && parts.length === 3) {
      if (!own(c)) return forbidden();
      return relay(await upstream(`/${path}`));
    }

    // DELETE alerts/:id
    if (method === "DELETE" && a === "alerts" && b && parts.length === 2) {
      if (!(await ownAlertIds(s.deviceId)).has(b)) return forbidden();
      return relay(await upstream(`/${path}`, { method: "DELETE" }));
    }

    // POST alerts/deleteMany
    if (method === "POST" && a === "alerts" && b === "deleteMany" && parts.length === 2) {
      const body = await req.json();
      const ids: unknown = body.ids;
      if (!Array.isArray(ids) || ids.length === 0) return forbidden();
      const mine = await ownAlertIds(s.deviceId);
      if (!ids.every((id) => typeof id === "string" && mine.has(id))) return forbidden();
      return relay(
        await upstream(`/${path}`, { method: "POST", body: JSON.stringify({ ids }) }),
      );
    }
  } catch {
    return NextResponse.json({ error: "upstream_failed" }, { status: 502 });
  }

  return NextResponse.json({ error: "not_allowed" }, { status: 404 });
}

export const GET = (req: Request, ctx: Ctx) => handle(req, ctx, "GET");
export const POST = (req: Request, ctx: Ctx) => handle(req, ctx, "POST");
export const PUT = (req: Request, ctx: Ctx) => handle(req, ctx, "PUT");
export const DELETE = (req: Request, ctx: Ctx) => handle(req, ctx, "DELETE");
