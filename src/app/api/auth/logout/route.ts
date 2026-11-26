import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

function clear(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}

export async function POST() {
  return clear(NextResponse.json({ ok: true }));
}

/** Used for server-side redirects when the session is no longer valid upstream. */
export async function GET(req: Request) {
  return clear(NextResponse.redirect(new URL("/login", req.url)));
}
