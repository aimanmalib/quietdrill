import { NextResponse } from "next/server";

// The browser may only talk to this site: no other host, no form posts, no frames. Development needs two exceptions.
const dev = process.env.NODE_ENV === "development";
const CSP = [
  "default-src 'self'",
  `connect-src 'self'${dev ? " ws:" : ""}`,
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join("; ");

// Pages carry `no-transform` so a CDN in front (Cloudflare) does not inject its own analytics script into the HTML.
// no-transform also stops the CDN compressing, so the origin must compress: see deploy/route.traefik.tmpl.yaml.
export function proxy() {
  const response = NextResponse.next();
  response.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate, no-transform");
  response.headers.set("Content-Security-Policy", CSP);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export const config = {
  // pages only: skip Next internals and anything with a file extension (fonts, images, icons)
  matcher: ["/((?!_next/|.*\\..*).*)"],
};
