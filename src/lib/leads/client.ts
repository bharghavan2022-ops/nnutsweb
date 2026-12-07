"use client";

import { ENQUIRY_EVENT, track } from "@/lib/analytics/events";
import { classifyTraffic } from "@/lib/analytics/referrer";
import type { EnquiryInput } from "./schema";

/**
 * Browser helpers for the enquiry and audit forms.
 * Attribution: UTMs and landing page are captured on the first page view of the
 * session (call `captureAttribution()` once in the root layout) and attached to every submission.
 */

const KEY = "nnuts_attribution";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

export function captureAttribution(): void {
  if (typeof window === "undefined" || sessionStorage.getItem(KEY)) return;
  const params = new URLSearchParams(window.location.search);
  const data: Record<string, string> = { landing_page: window.location.pathname + window.location.search };
  for (const k of UTM_KEYS) {
    const v = params.get(k);
    if (v) data[k] = v;
  }
  if (document.referrer && !document.referrer.startsWith(window.location.origin)) data.referrer = document.referrer;
  sessionStorage.setItem(KEY, JSON.stringify(data));

  // Tell GTM/GA4 how this visit arrived, so AI-assistant referrals can be reported separately.
  const { channel, source } = classifyTraffic(data.referrer, window.location.hostname, data.utm_source);
  track("traffic_source", { traffic_channel: channel, traffic_source: source });
}

export function currentAttribution(source?: string): EnquiryInput["attribution"] {
  let stored: Record<string, string> = {};
  try {
    stored = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    /* ignore */
  }
  return { ...stored, page_path: window.location.pathname, source };
}

export type SubmitResponse =
  | { ok: true; enquiryId: string }
  | { ok: false; code: string; message: string; fields?: Record<string, string[]>; retryAfter?: number };

type EnquiryFields = Omit<EnquiryInput, "attribution" | "form_started_at" | "turnstile_token" | "company_website">;

export async function postEnquiry(
  fields: EnquiryFields,
  meta: { formStartedAt: number; honeypot?: string; turnstileToken?: string; source?: string },
): Promise<SubmitResponse> {
  const payload = {
    ...fields,
    attribution: currentAttribution(meta.source),
    form_started_at: meta.formStartedAt,
    company_website: meta.honeypot ?? "",
    turnstile_token: meta.turnstileToken,
  };

  let res: Response;
  try {
    res = await fetch("/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    return { ok: false, code: "network", message: "We couldn't reach the server. Check your connection and try again." };
  }

  const data = await res.json().catch(() => null);
  if (res.ok && data?.ok) {
    // Fire the conversion only after the server confirms the lead was stored.
    track(ENQUIRY_EVENT[fields.route], { enquiry_route: fields.route, source: meta.source });
    return { ok: true, enquiryId: data.enquiryId };
  }
  return {
    ok: false,
    code: data?.error?.code ?? "server_error",
    message: data?.error?.message ?? "Something went wrong. Please try again.",
    fields: data?.error?.fields,
    retryAfter: Number(res.headers.get("Retry-After")) || undefined,
  };
}
