import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export async function GET(req: Request) {
  const jar = await cookies();
  if (!(await verifySession(jar.get(SESSION_COOKIE)?.value))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) {
    return NextResponse.json({ error: "bad_coordinates" }, { status: 400 });
  }

  const key = process.env.LOCATIONIQ_KEY;
  if (!key) return NextResponse.json({ error: "not_configured" }, { status: 503 });

  const url = new URL("https://us1.locationiq.com/v1/reverse");
  url.searchParams.set("key", key);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("format", "json");

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
    if (!res.ok) return NextResponse.json({ error: "lookup_failed" }, { status: 502 });
    const data = (await res.json()) as { display_name?: string };
    return NextResponse.json({ address: data.display_name ?? "" });
  } catch {
    return NextResponse.json({ error: "lookup_failed" }, { status: 502 });
  }
}
