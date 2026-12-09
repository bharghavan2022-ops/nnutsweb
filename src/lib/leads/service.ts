import "server-only";
import { env } from "@/lib/env";
import { acknowledgeEnquirer, notifyOwner } from "@/lib/notify/email";
import type { Enquiry } from "./schema";
import { getLeadStore, type EnquiryRecord, type SubmitResult } from "./store";

export interface SubmitContext {
  ipHash: string | null;
  userAgent: string | null;
}

/** Flatten a validated enquiry into the storage record. Anti-spam fields are dropped here. */
export function toRecord(input: Enquiry, ctx: SubmitContext, now = new Date()): EnquiryRecord {
  const owner = env.owners[input.route][0];
  const base: EnquiryRecord = {
    route: input.route,
    name: input.name,
    email: input.email,
    phone: input.phone,
    brand: input.brand,
    preferred_contact: input.preferred_contact,
    brief: input.brief,
    consent_at: now.toISOString(),
    ...input.attribution,
    owner,
    notification_status: env.resend && owner ? "pending" : "disabled",
    ip_hash: ctx.ipHash,
    user_agent: ctx.userAgent?.slice(0, 300) ?? undefined,
  };

  switch (input.route) {
    case "growth":
    case "creative":
      return {
        ...base,
        service_type: input.service_type,
        requirement: input.requirement,
        budget_range: input.budget_range,
        timeline: input.timeline,
      };
    case "audit":
      return {
        ...base,
        instagram_handle: input.instagram_handle.toLowerCase(),
        audit_run_id: input.audit_run_id,
        service_type: input.wants_consultation ? "Detailed audit + consultation" : "Detailed audit",
      };
  }
}

/**
 * Store first, then notify. A notification failure never loses the lead:
 * it is recorded on the enquiry so the team can follow up from the pipeline view.
 */
export async function submitEnquiry(input: Enquiry, ctx: SubmitContext): Promise<SubmitResult> {
  const store = getLeadStore();
  const record = toRecord(input, ctx);

  const audit = record.audit_run_id ? await store.getAuditRun(record.audit_run_id) : null;
  if (record.audit_run_id && !audit) {
    record.audit_run_id = undefined; // stale/forged reference — keep the lead, drop the link
  }

  const result = await store.submitEnquiry(record);

  // Owner notification and enquirer acknowledgement run in parallel; neither can fail the request.
  const [ownerStatus] = await Promise.all([
    record.notification_status === "pending" ? notifyOwner(record, result, audit) : Promise.resolve(null),
    acknowledgeEnquirer(record, result),
  ]);
  if (ownerStatus) {
    await store.setNotificationStatus(result.enquiry_id, ownerStatus).catch((err) => {
      console.error("[leads] could not record notification status", err);
    });
  }

  return result;
}
