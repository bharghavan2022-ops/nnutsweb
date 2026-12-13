import type { EnquiryRoute } from "../schema";

/** Flat record handed to storage — matches the `submit_enquiry(p jsonb)` SQL contract. */
export interface EnquiryRecord {
  route: EnquiryRoute;
  name: string;
  email: string;
  phone?: string;
  brand?: string;
  service_type?: string;
  requirement?: string;
  budget_range?: string;
  timeline?: string;
  brief?: string;
  preferred_contact?: string;
  instagram_handle?: string;
  audit_run_id?: string;
  consent_at: string;
  source?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_term?: string;
  utm_content?: string;
  page_path?: string;
  landing_page?: string;
  referrer?: string;
  owner?: string;
  notification_status: "pending" | "disabled";
  ip_hash?: string | null;
  user_agent?: string;
}

export interface SubmitResult {
  enquiry_id: string;
  contact_id: string;
  is_duplicate: boolean;
  duplicate_of: string | null;
}

export interface AuditRunRecord {
  handle: string;
  mode: "automated" | "manual";
  status: "assessed" | "limited" | "not_found" | "ineligible" | "manual_review" | "error";
  assessed_count: number;
  overall_score: number | null;
  result: unknown;
  ip_hash?: string | null;
}

export interface LeadStore {
  readonly kind: "supabase" | "file";
  submitEnquiry(record: EnquiryRecord): Promise<SubmitResult>;
  setNotificationStatus(enquiryId: string, status: "sent" | "failed" | "disabled"): Promise<void>;
  saveAuditRun(run: AuditRunRecord): Promise<{ id: string }>;
  auditRunExists(id: string): Promise<boolean>;
  /** The saved audit run, so the owner alert can include the visitor's scorecard. Null if not found. */
  getAuditRun(id: string): Promise<AuditRunRecord | null>;
  ping(): Promise<boolean>;
  /** Deletes what the privacy notice says we don't keep. See RETENTION_DAYS. */
  purgeExpired(): Promise<PurgeResult>;
}

/** Must match the periods stated on the privacy page. */
export const RETENTION_DAYS = { unusedAudit: 90, spamEnquiry: 30 } as const;

export interface PurgeResult {
  audit_runs_deleted: number;
  spam_enquiries_deleted: number;
}

export class StoreUnavailableError extends Error {}
