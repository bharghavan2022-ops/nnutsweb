import { enquirySchema } from "@/lib/leads/schema";
import { submitEnquiry } from "@/lib/leads/service";
import { StoreUnavailableError } from "@/lib/leads/store";
import { enquiryLimiter } from "@/lib/security/rate-limit";
import { BodyTooLargeError, clientIp, hashIp, isAllowedOrigin, readJson } from "@/lib/security/request";
import { checkHeuristics, verifyTurnstile } from "@/lib/security/spam";
import { fail, ok, validationError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/enquiries
 * One endpoint for all three enquiry routes (growth | creative | audit),
 * discriminated by `route`. Order: origin → rate limit → parse → validate → spam → store → notify.
 */
export async function POST(req: Request) {
  if (!isAllowedOrigin(req)) return fail(403, "forbidden_origin", "Cross-site submissions are not allowed.");

  const ip = clientIp(req);
  const limit = enquiryLimiter.check(`enquiry:${ip ?? "unknown"}`);
  if (!limit.ok) {
    return fail(429, "rate_limited", "Too many submissions. Please try again shortly.", {
      headers: { "Retry-After": String(limit.retryAfterSeconds) },
    });
  }

  let body: unknown;
  try {
    body = await readJson(req);
  } catch (err) {
    return err instanceof BodyTooLargeError
      ? fail(413, "payload_too_large", "Submission is too large.")
      : fail(400, "invalid_json", "Request body must be JSON.");
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const heuristics = checkHeuristics(parsed.data);
  if (!heuristics.ok) {
    // Bots get a generic rejection; real users who were simply very fast can resubmit.
    console.warn("[enquiries] spam heuristic", heuristics.reason);
    return fail(400, "rejected", "We couldn't accept this submission. Please wait a moment and try again.");
  }
  const captcha = await verifyTurnstile(parsed.data.turnstile_token, ip);
  if (!captcha.ok) return fail(400, "captcha_failed", "Please complete the verification and try again.");

  try {
    const result = await submitEnquiry(parsed.data, { ipHash: hashIp(ip), userAgent: req.headers.get("user-agent") });
    return ok({ enquiryId: result.enquiry_id, route: parsed.data.route }, 201);
  } catch (err) {
    if (err instanceof StoreUnavailableError) {
      console.error("[enquiries]", err.message);
      return fail(503, "unavailable", "Enquiries are temporarily unavailable. Please email us directly.");
    }
    console.error("[enquiries] submit failed", err);
    return fail(500, "server_error", "Something went wrong saving your enquiry. Please try again.");
  }
}
