import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === "/login") {
    if (session) return NextResponse.redirect(new URL("/", req.url));
    return NextResponse.next();
  }

  if (!session) {
    const url = new URL("/login", req.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything except API routes, static assets, PWA files and the offline page.
  matcher: [
    "/((?!api|_next/static|_next/image|offline|sw.js|firebase-messaging-sw.js|swe-worker|manifest.webmanifest|favicon.ico|icons|vehicles|logo.png|.*\\.(?:png|jpg|svg|ico|webp|woff2?)$).*)",
  ],
};
