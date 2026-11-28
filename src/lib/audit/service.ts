import "server-only";
import { getLeadStore } from "@/lib/leads/store";
import { fetchPublicProfile } from "./provider";
import { manualReviewVerdict, scoreProfile, type AuditVerdict } from "./score";

export type AuditOutcome =
  | { kind: "verdict"; auditRunId: string; verdict: AuditVerdict }
  | { kind: "not_found_or_ineligible"; auditRunId: string; handle: string };

/**
 * Cache verdicts per handle to protect NNUTS' Graph API quota
 * (Business Discovery calls count against the connected account's rate limit).
 */
const CACHE_TTL_MS = 6 * 60 * 60_000;
const cache = new Map<string, { at: number; verdict: AuditVerdict }>();

export async function runAudit(handle: string, ipHash: string | null): Promise<AuditOutcome> {
  const store = getLeadStore();
  const hit = cache.get(handle);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    const { id } = await store.saveAuditRun({ handle, mode: "automated", status: hit.verdict.status, assessed_count: hit.verdict.assessed_count, overall_score: hit.verdict.overall_score, result: { ...hit.verdict, cached: true }, ip_hash: ipHash });
    return { kind: "verdict", auditRunId: id, verdict: hit.verdict };
  }

  const fetched = await fetchPublicProfile(handle);

  if (fetched.kind === "not_found_or_ineligible") {
    const { id } = await store.saveAuditRun({ handle, mode: "automated", status: "ineligible", assessed_count: 0, overall_score: null, result: {}, ip_hash: ipHash });
    return { kind: "not_found_or_ineligible", auditRunId: id, handle };
  }

  if (fetched.kind !== "ok") {
    if (fetched.kind === "error") console.error("[audit] provider error", fetched.message);
    const verdict = manualReviewVerdict(handle);
    const { id } = await store.saveAuditRun({ handle, mode: "manual", status: fetched.kind === "error" ? "error" : "manual_review", assessed_count: 0, overall_score: null, result: verdict, ip_hash: ipHash });
    return { kind: "verdict", auditRunId: id, verdict };
  }

  const verdict = scoreProfile(fetched.profile);
  cache.set(handle, { at: Date.now(), verdict });
  const { id } = await store.saveAuditRun({ handle, mode: "automated", status: verdict.status, assessed_count: verdict.assessed_count, overall_score: verdict.overall_score, result: verdict, ip_hash: ipHash });
  return { kind: "verdict", auditRunId: id, verdict };
}
