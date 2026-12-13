import "server-only";
import { RETENTION_DAYS, type AuditRunRecord, type EnquiryRecord, type LeadStore, type PurgeResult, type SubmitResult } from "./types";

/**
 * Supabase adapter over PostgREST using the service-role key (server only).
 * No SDK dependency: three endpoints, plain fetch, explicit timeouts.
 */
/**
 * New-style keys (`sb_secret_…`) aren't JWTs and must be sent ONLY on the `apikey` header —
 * Supabase rejects them on `Authorization: Bearer`. Legacy `service_role` JWTs (start with "eyJ")
 * still get the Bearer header too, which is what they expect.
 */
export function supabaseHeaders(key: string): Record<string, string> {
  return {
    apikey: key,
    ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
    "Content-Type": "application/json",
  };
}

export function createSupabaseStore(cfg: { url: string; key: string }): LeadStore {
  const headers = supabaseHeaders(cfg.key);

  async function call<T>(path: string, init: RequestInit & { expectJson?: boolean } = {}): Promise<T> {
    const res = await fetch(`${cfg.url}/rest/v1/${path}`, {
      ...init,
      headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
      signal: AbortSignal.timeout(8_000),
      cache: "no-store",
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Supabase ${init.method ?? "GET"} ${path} failed: ${res.status} ${detail.slice(0, 300)}`);
    }
    return (init.expectJson === false ? undefined : await res.json()) as T;
  }

  return {
    kind: "supabase",

    submitEnquiry(record: EnquiryRecord) {
      return call<SubmitResult>("rpc/submit_enquiry", { method: "POST", body: JSON.stringify({ p: record }) });
    },

    async setNotificationStatus(enquiryId, status) {
      await call(`enquiries?id=eq.${encodeURIComponent(enquiryId)}`, {
        method: "PATCH",
        body: JSON.stringify({ notification_status: status }),
        headers: { Prefer: "return=minimal" },
        expectJson: false,
      });
    },

    async saveAuditRun(run: AuditRunRecord) {
      const rows = await call<{ id: string }[]>("audit_runs?select=id", {
        method: "POST",
        body: JSON.stringify(run),
        headers: { Prefer: "return=representation" },
      });
      return { id: rows[0].id };
    },

    async auditRunExists(id) {
      const rows = await call<{ id: string }[]>(`audit_runs?select=id&id=eq.${encodeURIComponent(id)}&limit=1`);
      return rows.length > 0;
    },

    async getAuditRun(id) {
      const rows = await call<AuditRunRecord[]>(
        `audit_runs?select=handle,mode,status,assessed_count,overall_score,result&id=eq.${encodeURIComponent(id)}&limit=1`,
      );
      return rows[0] ?? null;
    },

    purgeExpired() {
      return call<PurgeResult>("rpc/purge_expired", {
        method: "POST",
        body: JSON.stringify({ audit_days: RETENTION_DAYS.unusedAudit, spam_days: RETENTION_DAYS.spamEnquiry }),
      });
    },

    async ping() {
      try {
        await call("audit_runs?select=id&limit=1");
        return true;
      } catch {
        return false;
      }
    },
  };
}
