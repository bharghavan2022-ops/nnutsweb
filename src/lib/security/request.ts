import "server-only";
import { createHash } from "node:crypto";
import { env } from "@/lib/env";

/** Best-effort client IP from standard proxy headers (Vercel / Cloudflare / nginx). */
export function clientIp(req: Request): string | null {
  const h = req.headers;
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return h.get("cf-connecting-ip") ?? h.get("x-real-ip") ?? forwarded ?? null;
}

/** We never store raw IPs — only a salted hash for abuse correlation. */
export function hashIp(ip: string | null): string | null {
  if (!ip) return null;
  return createHash("sha256").update(`${env.ipHashSalt}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Reject cross-site form posts. Browsers always send Origin on POST fetches;
 * requests with no Origin (curl, server-to-server) are allowed outside production only.
 */
export function isAllowedOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return !env.isProduction;
  try {
    const allowed = new URL(env.siteUrl).origin;
    const self = new URL(req.url).origin;
    return origin === allowed || origin === self;
  } catch {
    return false;
  }
}

/** Parse a JSON body with a hard size cap (forms are small; reject anything large). */
export async function readJson(req: Request, maxBytes = 32_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new BodyTooLargeError();
  return JSON.parse(text);
}

export class BodyTooLargeError extends Error {}
