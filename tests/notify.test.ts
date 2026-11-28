import { afterEach, describe, expect, it, vi } from "vitest";
import type { EnquiryRecord, SubmitResult } from "@/lib/leads/store";
import { acknowledgeEnquirer, buildAcknowledgementEmail, notifyOwner } from "@/lib/notify/email";

const record: EnquiryRecord = {
  route: "growth",
  name: "Spammer — visit cheap-pills.example",
  email: "victim@example.com",
  brand: "<b>Buy now</b>",
  brief: "Click http://spam.example",
  consent_at: new Date().toISOString(),
  notification_status: "pending",
};
const result: SubmitResult = { enquiry_id: "e-1", contact_id: "c-1", is_duplicate: false, duplicate_of: null };

const withResend = () => {
  vi.stubEnv("RESEND_API_KEY", "re_test");
  vi.stubEnv("NOTIFY_FROM", "NNUTS <leads@example.com>");
  vi.stubEnv("OWNER_GROWTH_EMAIL", "growth@example.com, lead@example.com");
};

const captureFetch = () => {
  const calls: { headers: Record<string, string>; body: Record<string, unknown> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      calls.push({ headers: init.headers as Record<string, string>, body: JSON.parse(String(init.body)) });
      return new Response("{}", { status: 200 });
    }),
  );
  return calls;
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("acknowledgement email", () => {
  it("contains no user-supplied content, so it can't be used as a spam relay", () => {
    for (const route of ["growth", "creative", "audit"] as const) {
      const { subject, html, text } = buildAcknowledgementEmail(route);
      for (const s of [subject, html, text]) {
        expect(s).not.toContain("cheap-pills");
        expect(s).not.toContain("spam.example");
        expect(s).not.toContain("Buy now");
      }
    }
  });

  it("is sent to the enquirer with the route owner as reply-to and an idempotency key", async () => {
    withResend();
    const calls = captureFetch();
    expect(await acknowledgeEnquirer(record, result)).toBe("sent");
    expect(calls[0].body.to).toEqual(["victim@example.com"]);
    expect(calls[0].body.reply_to).toBe("growth@example.com");
    expect(calls[0].headers["Idempotency-Key"]).toBe("ack-e-1");
  });

  it("is skipped for repeat submissions and when disabled", async () => {
    withResend();
    const calls = captureFetch();
    expect(await acknowledgeEnquirer(record, { ...result, is_duplicate: true })).toBe("disabled");
    vi.stubEnv("SEND_ACKNOWLEDGEMENT", "false");
    expect(await acknowledgeEnquirer(record, result)).toBe("disabled");
    expect(calls).toHaveLength(0);
  });
});

describe("owner notification", () => {
  it("goes to every owner of the route, replying to the enquirer", async () => {
    withResend();
    const calls = captureFetch();
    expect(await notifyOwner(record, result)).toBe("sent");
    expect(calls[0].body.to).toEqual(["growth@example.com", "lead@example.com"]);
    expect(calls[0].body.reply_to).toBe("victim@example.com");
    expect(calls[0].headers["Idempotency-Key"]).toBe("enquiry-e-1");
  });

  it("reports failure instead of throwing when Resend rejects", async () => {
    withResend();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 422 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await notifyOwner(record, result)).toBe("failed");
  });

  it("is disabled without Resend config", async () => {
    expect(await notifyOwner(record, result)).toBe("disabled");
  });
});
