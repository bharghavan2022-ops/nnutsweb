import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  // Deliberately narrow: no script or style rules, so analytics and Turnstile keep working.
  { key: "Content-Security-Policy", value: "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'" },
];

/**
 * Old nnutsmedia.com URLs → new pages (permanent), so existing links and rankings carry over.
 * The old project slugs were template leftovers that didn't match the project names.
 */
const legacyRedirects = [
  ["/about-us", "/about"],
  ["/privacy-policy", "/privacy"],
  ["/post/:slug", "/blog/:slug"],
  ["/accessibility-statement", "/"],
  ["/blank-2", "/"],
  ["/work/baseline", "/work/green-tree-immigration"],
  ["/work/tera-design", "/work/arusuvai-arasu"],
  ["/work/soru", "/work/homeflix"],
  ["/work/lumina-tech", "/work/the-wilsons-bespoke"],
  ["/work/raylux", "/work/thambulaaa"],
  ["/work/wraps-&-knots", "/work/wraps-and-knots"],
  ["/work/wraps-%26-knots", "/work/wraps-and-knots"],
  ["/work/capri-allee:suffix(.*)", "/work/job-booster-india"],
] as const;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // AVIF first (smallest), WebP fallback for browsers without AVIF.
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  async redirects() {
    return legacyRedirects.map(([source, destination]) => ({ source, destination, permanent: true }));
  },
};

export default nextConfig;
