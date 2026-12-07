/**
 * Critical conversion events from the brief (§06). Pushed to the GTM dataLayer,
 * from where GA4 tags pick them up. Client-side only.
 */
export const CONVERSION_EVENTS = [
  "project_view",
  "solution_cta_click",
  "audit_started",
  "audit_completed",
  "detailed_audit_requested",
  "growth_enquiry",
  "creative_project_enquiry",
  "consultation_booked",
  /** Once per session: how the visit arrived (search, AI assistant, social…). See lib/analytics/referrer.ts. */
  "traffic_source",
] as const;

export type ConversionEvent = (typeof CONVERSION_EVENTS)[number];

/** Never put personal data (name, email, phone) in event params. */
export type EventParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

export function track(event: ConversionEvent, params: EventParams = {}): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer ?? [];
  window.dataLayer.push({ event, ...params });
}

/** Maps an enquiry route to the conversion event the client should fire on success. */
export const ENQUIRY_EVENT = {
  growth: "growth_enquiry",
  creative: "creative_project_enquiry",
  audit: "detailed_audit_requested",
} as const satisfies Record<string, ConversionEvent>;
