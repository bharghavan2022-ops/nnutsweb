import "server-only";
import { env } from "@/lib/env";

/** Humans take longer than this to fill even the shortest form. */
export const MIN_FILL_MS = 3_000;
/** Forms older than this are stale (and timestamps far in the future are forged). */
export const MAX_FORM_AGE_MS = 24 * 60 * 60_000;

export type SpamVerdict = { ok: true } | { ok: false; reason: "honeypot" | "too_fast" | "stale" | "captcha" };

export function checkHeuristics(
  input: { company_website?: string; form_started_at: number },
  opts: { now?: number; minFillMs?: number } = {},
): SpamVerdict {
  const now = opts.now ?? Date.now();
  if (input.company_website && input.company_website.trim() !== "") return { ok: false, reason: "honeypot" };
  const elapsed = now - input.form_started_at;
  if (elapsed < (opts.minFillMs ?? MIN_FILL_MS)) return { ok: false, reason: "too_fast" };
  if (elapsed > MAX_FORM_AGE_MS) return { ok: false, reason: "stale" };
  return { ok: true };
}

/**
 * Cloudflare Turnstile verification. Enforced only when TURNSTILE_SECRET_KEY is set.
 * Fails closed: if verification is configured but Cloudflare is unreachable, we reject.
 */
export async function verifyTurnstile(token: string | undefined, ip: string | null): Promise<SpamVerdict> {
  const secret = env.turnstileSecret;
  if (!secret) return { ok: true };
  if (!token) return { ok: false, reason: "captcha" };

  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.set("remoteip", ip);

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5_000),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success ? { ok: true } : { ok: false, reason: "captcha" };
  } catch {
    return { ok: false, reason: "captcha" };
  }
}
