import { parseInstagramProfile } from "@/lib/audit/instagram";
import { runAudit } from "@/lib/audit/service";
import { parseAnswers } from "@/lib/audit/selfcheck";
import { auditCheckSchema } from "@/lib/leads/schema";
import { StoreUnavailableError } from "@/lib/leads/store";
import { auditLimiter } from "@/lib/security/rate-limit";
import { BodyTooLargeError, clientIp, hashIp, isAllowedOrigin, readJson } from "@/lib/security/request";
import { checkHeuristics, verifyTurnstile } from "@/lib/security/spam";
import { fail, ok, validationError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/audit — 9X Instagram Audit quick verdict.
 * paste link → validate → assess public signals → verdict (or honest manual-review fallback).
 * The returned auditRunId is passed back with the detailed-audit enquiry.
 */
export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) return fail(403, "forbidden_origin", "Cross-site requests are not allowed.");

  const ip = clientIp(req);
  const limit = auditLimiter.check(`audit:${ip ?? "unknown"}`);
  if (!limit.ok) {
    return fail(429, "rate_limited", "You've run several audits recently. Please try again later.", {
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  let body: unknown;
  try {
    body = await readJson(req, 8_000);
  } catch (err) {
    return err instanceof BodyTooLargeError
      ? fail(413, "payload_too_large", "Request is too large.")
      : fail(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = auditCheckSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const profile = parseInstagramProfile(parsed.data.profile);
  if (!profile.ok) return fail(422, "invalid_profile", profile.error, { fields: { profile: [profile.error] } });

  const answers = parseAnswers(parsed.data.answers);
  if (!answers.ok) return fail(422, "invalid_answers", answers.error);

  // Audit form is one field, so allow a shorter fill time than the enquiry forms.
  const heuristics = checkHeuristics(parsed.data, { minFillMs: 1_000 });
  if (!heuristics.ok) return fail(400, "rejected", "We couldn't run this audit. Please try again.");
  const captcha = await verifyTurnstile(parsed.data.turnstile_token, ip);
  if (!captcha.ok) return fail(400, "captcha_failed", "Please complete the verification and try again.");

  try {
    const outcome = await runAudit(profile.handle, hashIp(ip), answers.answers, parsed.data.mode);
    if (outcome.kind === "not_found_or_ineligible") {
      return ok({
        auditRunId: outcome.auditRunId,
        status: "ineligible" as const,
        handle: outcome.handle,
        message:
          "We couldn't read this profile automatically. Instant audits work for public Business or Creator accounts. " +
          "You can still request a manual review below.",
      });
    }
    return ok({ auditRunId: outcome.auditRunId, status: outcome.verdict.status, verdict: outcome.verdict });
  } catch (err) {
    if (err instanceof StoreUnavailableError) return fail(503, "unavailable", "The audit is temporarily unavailable.");
    console.error("[audit] failed", err);
    return fail(500, "server_error", "Something went wrong running the audit. Please try again.");
  }
}
