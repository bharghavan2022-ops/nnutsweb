import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getLeadStore } from "@/lib/leads/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/health — for uptime monitoring. Reports which integrations are live, never secrets.
 * The daily Vercel cron also uses it to apply the retention periods in the privacy notice.
 * A spoofed user agent can only trigger that early in the day, never delete anything not yet expired.
 */
export async function GET(req: Request) {
  const scheduled = req.headers.get("user-agent")?.startsWith("vercel-cron") ?? false;
  let store: string = "unconfigured";
  let storeOk = false;
  try {
    const s = getLeadStore();
    store = s.kind;
    storeOk = await s.ping();
    if (scheduled && storeOk) {
      try {
        console.log("[retention] purged", JSON.stringify(await s.purgeExpired()));
      } catch (err) {
        console.error("[retention] purge failed", err instanceof Error ? err.message : err);
      }
    }
  } catch {
    /* unconfigured in production */
  }

  const body = {
    ok: storeOk,
    store,
    integrations: {
      email: Boolean(env.resend),
      turnstile: Boolean(env.turnstileSecret),
      instagramAudit: env.metaGraph ? "automated" : "manual_review",
    },
  };
  return NextResponse.json(body, { status: storeOk ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
