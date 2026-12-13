import "server-only";
import { getLeadStore } from "@/lib/leads/store";
import { fetchPublicProfile, type PublicProfile } from "./provider";
import { manualReviewVerdict, scoreProfile, type AuditVerdict } from "./score";
import type { Answers } from "./selfcheck";

export type AuditOutcome =
  | { kind: "verdict"; auditRunId: string; verdict: AuditVerdict }
  | { kind: "not_found_or_ineligible"; auditRunId: string; handle: string };

/**
 * Cache the *public profile* per handle (not the verdict) to protect NNUTS' Graph API quota:
 * Business Discovery calls count against the connected account's rate limit. Caching the
 * profile lets a visitor add self-check answers and re-score without a second API call.
 */
const CACHE_TTL_MS = 6 * 60 * 60_000;
const cache = new Map<string, { at: number; profile: PublicProfile }>();

export async function runAudit(handle: string, ipHash: string | null, answers: Answers = {}, mode: "self" | "automated" = "automated"): Promise<AuditOutcome> {
  const store = getLeadStore();
  const withAnswers = Object.keys(answers).length > 0;
  const save = async (verdict: AuditVerdict, mode: "automated" | "manual", status: "assessed" | "limited" | "manual_review" | "error", extra: Record<string, unknown> = {}) => {
    const { id } = await store.saveAuditRun({
      handle,
      mode,
      status,
      assessed_count: verdict.assessed_count,
      overall_score: verdict.overall_score,
      result: { ...verdict, ...(withAnswers ? { self_check: answers } : {}), ...extra },
      ip_hash: ipHash,
    });
    return id;
  };

  // Question audit: built only from the visitor's answers, so Instagram is never called.
  if (mode === "self") {
    const verdict = manualReviewVerdict(handle, new Date(), answers);
    return { kind: "verdict", auditRunId: await save(verdict, "manual", verdict.status), verdict };
  }

  const hit = cache.get(handle);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    const verdict = scoreProfile(hit.profile, new Date(), answers);
    return { kind: "verdict", auditRunId: await save(verdict, "automated", verdict.status, { cached: true }), verdict };
  }

  const fetched = await fetchPublicProfile(handle);

  if (fetched.kind === "not_found_or_ineligible") {
    const { id } = await store.saveAuditRun({ handle, mode: "automated", status: "ineligible", assessed_count: 0, overall_score: null, result: {}, ip_hash: ipHash });
    return { kind: "not_found_or_ineligible", auditRunId: id, handle };
  }

  if (fetched.kind !== "ok") {
    if (fetched.kind === "error") console.error("[audit] provider error", fetched.message);
    const verdict = manualReviewVerdict(handle, new Date(), answers);
    return { kind: "verdict", auditRunId: await save(verdict, "manual", fetched.kind === "error" ? "error" : verdict.status), verdict };
  }

  cache.set(handle, { at: Date.now(), profile: fetched.profile });
  const verdict = scoreProfile(fetched.profile, new Date(), answers);
  return { kind: "verdict", auditRunId: await save(verdict, "automated", verdict.status), verdict };
}
