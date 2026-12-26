import { requestError } from "@/server/guard";
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/") && req.method === "POST") {
    const status = requestError(req);
    if (status)
      return NextResponse.json({ error: "Solicitud no admitida." }, { status });
    return NextResponse.next();
  }
  const isLoggedIn = !!req.auth;
  const role = req.auth?.user?.role;

  if (pathname.startsWith("/plataforma")) {
    if (!isLoggedIn) return NextResponse.redirect(new URL("/login", req.url));
    if (role !== "SUPER_ADMIN" || req.auth?.user?.barbershopId)
      return NextResponse.redirect(new URL("/", req.url));
  }
  if (pathname.startsWith("/admin")) {
    if (!isLoggedIn) return NextResponse.redirect(new URL("/login", req.url));
    if (role === "SUPER_ADMIN" && !req.auth?.user?.barbershopId)
      return NextResponse.redirect(new URL("/plataforma", req.url));
    if (!["SUPER_ADMIN", "OWNER", "RECEPTION"].includes(role ?? ""))
      return NextResponse.redirect(new URL("/", req.url));
  }
  if (pathname.startsWith("/barbero")) {
    if (!isLoggedIn) return NextResponse.redirect(new URL("/login", req.url));
    if (role !== "BARBER") return NextResponse.redirect(new URL("/", req.url));
  }
  return NextResponse.next();
});

export const config = {
  matcher: [
    "/api/cola",
    "/api/platform",
    "/api/mail",
    "/api/account",
    "/api/checkout",
    "/api/admin/:path*",
    "/api/barbero/:path*",
    "/api/public/:path*",
    "/plataforma/:path*",
    "/admin/:path*",
    "/barbero/:path*",
  ],
};
