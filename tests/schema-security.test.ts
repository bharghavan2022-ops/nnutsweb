import { describe, expect, it } from "vitest";
import { enquirySchema } from "@/lib/leads/schema";
import { createRateLimiter } from "@/lib/security/rate-limit";
import { checkHeuristics } from "@/lib/security/spam";
import { buildOwnerEmail } from "@/lib/notify/email";

const base = {
  name: "Asha Rao",
  email: "  Asha@Brand.Example ",
  brand: "Brand Co",
  consent: true,
  form_started_at: Date.now() - 30_000,
  company_website: "",
};

describe("enquirySchema", () => {
  it("accepts a growth enquiry and normalises email", () => {
    const r = enquirySchema.safeParse({
      ...base,
      route: "growth",
      service_type: "Campaign strategy",
      requirement: "Launch campaign for a new product line",
      budget_range: "Not sure yet",
      timeline: "1–3 months",
    });
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.email).toBe("asha@brand.example");
      expect(r.data.preferred_contact).toBe("Email");
      expect(r.data.attribution).toEqual({});
    }
  });

  it("requires a real brief for creative projects", () => {
    const r = enquirySchema.safeParse({
      ...base,
      route: "creative",
      service_type: "Product shoot",
      requirement: "Shoot",
      budget_range: "₹1L – ₹3L",
      timeline: "ASAP",
      brief: "short",
    });
    expect(r.success).toBe(false);
  });

  it("rejects missing consent and bad email", () => {
    const r = enquirySchema.safeParse({ ...base, consent: false, email: "nope", route: "audit", instagram_handle: "brand" });
    expect(r.success).toBe(false);
  });

  it("rejects unknown routes", () => {
    expect(enquirySchema.safeParse({ ...base, route: "careers" }).success).toBe(false);
  });
});

describe("spam heuristics", () => {
  const now = 1_000_000_000;
  it("catches the honeypot", () => {
    expect(checkHeuristics({ company_website: "http://spam", form_started_at: now - 60_000 }, { now })).toEqual({ ok: false, reason: "honeypot" });
  });
  it("catches instant submissions", () => {
    expect(checkHeuristics({ form_started_at: now - 500 }, { now })).toEqual({ ok: false, reason: "too_fast" });
  });
  it("passes a normal human", () => {
    expect(checkHeuristics({ form_started_at: now - 45_000 }, { now }).ok).toBe(true);
  });
});

describe("rate limiter", () => {
  it("blocks after the limit and recovers after the window", () => {
    let t = 0;
    const rl = createRateLimiter({ limit: 2, windowMs: 1_000, now: () => t });
    expect(rl.check("a").ok).toBe(true);
    expect(rl.check("a").ok).toBe(true);
    const blocked = rl.check("a");
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(rl.check("b").ok).toBe(true);
    t = 1_001;
    expect(rl.check("a").ok).toBe(true);
  });
});

describe("owner email", () => {
  it("escapes HTML and strips newlines from the subject", () => {
    const { subject, html } = buildOwnerEmail(
      { route: "growth", name: "<script>x</script>", email: "a@b.co", brand: "Evil\r\nBcc: x@y.z", consent_at: "", notification_status: "pending" },
      { enquiry_id: "e1", contact_id: "c1", is_duplicate: false, duplicate_of: null },
    );
    expect(subject).not.toMatch(/[\r\n]/);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
