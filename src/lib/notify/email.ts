import "server-only";
import { site } from "@/content/site";
import { env } from "@/lib/env";
import type { AuditRunRecord, EnquiryRecord, SubmitResult } from "@/lib/leads/store";

const ROUTE_LABEL: Record<EnquiryRecord["route"], string> = {
  growth: "Growth consultation",
  creative: "Creative project brief",
  audit: "9X Audit — detailed audit request",
};

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Strip CR/LF so user input can never inject headers via the subject line. */
const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").slice(0, 120);

/**
 * One-glance summary of the scorecard the visitor saw, for the audit alert.
 * Read defensively: `result` is stored JSON, so never assume its shape.
 */
export function summariseAudit(run: AuditRunRecord | null | undefined): { result?: string; basis?: string; actions?: string } {
  if (!run) return {};
  const r = (run.result ?? {}) as {
    band?: { label?: unknown };
    basis?: { measured?: unknown; self_reported?: unknown };
    actions?: { title?: unknown }[];
    self_check?: unknown;
  };
  const scored = typeof run.overall_score === "number";
  const result = scored
    ? `${run.overall_score}/100${typeof r.band?.label === "string" ? ` (${r.band.label})` : ""}`
    : run.assessed_count > 0
      ? `Limited: ${run.assessed_count} areas assessed, no overall score`
      : "Not scored (manual review)";
  const parts = [
    typeof r.basis?.measured === "number" && r.basis.measured > 0 && `${r.basis.measured} measured`,
    typeof r.basis?.self_reported === "number" && r.basis.self_reported > 0 && `${r.basis.self_reported} self-reported`,
  ].filter(Boolean);
  const titles = (Array.isArray(r.actions) ? r.actions : [])
    .map((a) => (typeof a?.title === "string" ? a.title : ""))
    .filter(Boolean)
    .slice(0, 3);
  return {
    result,
    basis: parts.length ? `${parts.join(", ")} areas` : undefined,
    actions: titles.length ? titles.join("; ") : undefined,
  };
}

export function buildOwnerEmail(record: EnquiryRecord, result: SubmitResult, audit?: AuditRunRecord | null) {
  const subject = oneLine(
    `${result.is_duplicate ? "[Repeat] " : ""}${ROUTE_LABEL[record.route]}: ${record.brand ?? record.name}`,
  );
  const summary = summariseAudit(audit);

  const rows: [string, string | undefined][] = [
    ["Name", record.name],
    ["Email", record.email],
    ["Phone", record.phone],
    ["Brand", record.brand],
    ["Preferred contact", record.preferred_contact],
    ["Service", record.service_type],
    ["Requirement", record.requirement],
    ["Budget", record.budget_range],
    ["Timeline", record.timeline],
    ["Instagram", record.instagram_handle ? `@${record.instagram_handle}` : undefined],
    ["Quick verdict", summary.result],
    ["Verdict basis", summary.basis],
    ["Their top actions", summary.actions],
    ["Brief", record.brief],
    ["Source", [record.utm_source, record.utm_medium, record.utm_campaign].filter(Boolean).join(" / ") || record.source],
    ["Page", record.page_path],
    ["Repeat of", result.duplicate_of ?? undefined],
    ["Enquiry ID", result.enquiry_id],
  ];

  const present = rows.filter((r): r is [string, string] => Boolean(r[1]));
  const html = `<table cellpadding="6" style="font-family:system-ui,sans-serif;font-size:14px;border-collapse:collapse">${present
    .map(
      ([k, v]) =>
        `<tr><td style="color:#666;vertical-align:top;white-space:nowrap">${k}</td><td style="white-space:pre-wrap">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>`;
  const text = present.map(([k, v]) => `${k}: ${v}`).join("\n");

  return { subject, html, text };
}

/**
 * Notify the owner(s) of the enquiry route via Resend.
 * Returns "disabled" when not configured; never throws — the lead is already stored.
 */
export async function notifyOwner(
  record: EnquiryRecord,
  result: SubmitResult,
  audit?: AuditRunRecord | null,
): Promise<"sent" | "failed" | "disabled"> {
  const to = env.owners[record.route];
  if (!env.resend || to.length === 0) return "disabled";
  const { subject, html, text } = buildOwnerEmail(record, result, audit);
  return send({ to, replyTo: record.email, subject, html, text, idempotencyKey: `enquiry-${result.enquiry_id}` });
}

const NEXT_STEPS: Record<EnquiryRecord["route"], string[]> = {
  growth: [
    "The right person on our growth team reads your brief.",
    "We reply with questions or a time to talk.",
    "If it's a fit, we come back with an approach, timeline and budget.",
  ],
  creative: [
    "Our production team reads your project brief.",
    "We reply with questions, or to set up a short call about the project.",
    "If it's a fit, we come back with an approach, timeline and budget.",
  ],
  audit: [
    "A team member reviews your Instagram profile across all nine areas.",
    "We send you the written audit.",
    "If you asked for a consultation, we'll suggest a time to walk through it together.",
  ],
};

/**
 * Acknowledgement to the person who enquired.
 *
 * Anti-abuse: anyone can type someone else's address into a form, so this email contains
 * NO user-supplied content (no name, brief or company) — only fixed NNUTS copy. That makes it
 * useless as a spam relay. It is also skipped for repeat submissions.
 */
export function buildAcknowledgementEmail(route: EnquiryRecord["route"]) {
  const subject =
    route === "audit" ? "We've received your 9X Audit request" : route === "creative" ? "We've received your project brief" : "We've received your growth brief";
  const steps = NEXT_STEPS[route];
  const contact = [site.contact.email, site.contact.phone].filter(Boolean).join(" · ");

  const text = [
    "Hello,",
    "",
    `Thanks for getting in touch with ${site.name}. Your enquiry has reached us.`,
    "",
    "What happens next:",
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    "",
    contact ? `If anything is urgent, reach us at ${contact}.` : "",
    "",
    `— ${site.name}`,
    "",
    "You're receiving this because this address was used on an enquiry form at our website. If that wasn't you, you can ignore this email.",
  ]
    .filter((l, i, a) => !(l === "" && a[i - 1] === ""))
    .join("\n");

  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.55;color:#121211;max-width:560px">
<p>Hello,</p>
<p>Thanks for getting in touch with ${escapeHtml(site.name)}. Your enquiry has reached us.</p>
<p style="margin-bottom:6px"><strong>What happens next</strong></p>
<ol style="padding-left:20px;margin-top:0">${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ol>
${contact ? `<p>If anything is urgent, reach us at ${escapeHtml(contact)}.</p>` : ""}
<p>— ${escapeHtml(site.name)}</p>
<p style="color:#64615a;font-size:12px">You're receiving this because this address was used on an enquiry form at our website. If that wasn't you, you can ignore this email.</p>
</div>`;

  return { subject, html, text };
}

export async function acknowledgeEnquirer(record: EnquiryRecord, result: SubmitResult): Promise<"sent" | "failed" | "disabled"> {
  if (!env.resend || !env.sendAcknowledgement || result.is_duplicate) return "disabled";
  const { subject, html, text } = buildAcknowledgementEmail(record.route);
  const replyTo = env.owners[record.route][0];
  return send({ to: [record.email], replyTo, subject, html, text, idempotencyKey: `ack-${result.enquiry_id}` });
}

async function send(msg: { to: string[]; replyTo?: string; subject: string; html: string; text: string; idempotencyKey: string }) {
  const resend = env.resend;
  if (!resend) return "disabled" as const;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resend.apiKey}`,
        "Content-Type": "application/json",
        // Resend de-duplicates retries carrying the same key.
        "Idempotency-Key": msg.idempotencyKey,
      },
      body: JSON.stringify({
        from: resend.from,
        to: msg.to,
        ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      console.error("[notify] Resend rejected", res.status, (await res.text()).slice(0, 300));
      return "failed" as const;
    }
    return "sent" as const;
  } catch (err) {
    console.error("[notify] Resend unreachable", err);
    return "failed" as const;
  }
}
