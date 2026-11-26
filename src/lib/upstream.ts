import "server-only";

/** Server-side call to the Sultan Tracker API with the shared bearer token. */
export async function upstream(path: string, init: RequestInit = {}): Promise<Response> {
  const base =
    process.env.SULTAN_API_BASE_URL || process.env.NEXT_PUBLIC_API_URL || "https://rangs-api.sultantracker.com";
  const token = process.env.SULTAN_API_TOKEN;
  if (!token) throw new Error("SULTAN_API_TOKEN is not set in .env.local");

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

  return fetch(new URL(path.replace(/^\/?/, "/"), base), {
    ...init,
    headers,
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(60_000),
  });
}
