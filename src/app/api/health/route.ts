import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getLeadStore } from "@/lib/leads/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/health — for uptime monitoring. Reports which integrations are live, never secrets. */
export async function GET() {
  let store: string = "unconfigured";
  let storeOk = false;
  try {
    const s = getLeadStore();
    store = s.kind;
    storeOk = await s.ping();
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
