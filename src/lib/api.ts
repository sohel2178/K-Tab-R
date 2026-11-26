"use client";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function signOutAndLeave() {
  try {
    // Leave the vehicle's notification topic before the session goes away.
    const { disablePush } = await import("./push");
    await Promise.race([disablePush(false), new Promise((r) => setTimeout(r, 3000))]);
  } catch {
    /* never block sign-out on push */
  }
  try {
    await fetch("/api/auth/logout", { method: "POST" });
  } finally {
    window.location.replace("/login");
  }
}

/** Calls the Sultan API through the app's server proxy. */
export async function api<T>(
  path: string,
  opts: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const res = await fetch(`/api/sultan/${path.replace(/^\//, "")}`, {
    method: opts.method ?? (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "Content-Type": "application/json" } : undefined,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });

  if (res.status === 401) {
    await signOutAndLeave();
    throw new ApiError(401, "signed_out");
  }
  if (!res.ok) throw new ApiError(res.status, `request_failed_${res.status}`);

  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export async function logout() {
  await signOutAndLeave();
}
