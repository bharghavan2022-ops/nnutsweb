import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFileStore } from "@/lib/leads/store/file";
import type { EnquiryRecord } from "@/lib/leads/store";

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "nnuts-store-"));
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const rec = (over: Partial<EnquiryRecord> = {}): EnquiryRecord => ({
  route: "growth",
  name: "Asha",
  email: "asha@example.com",
  consent_at: new Date().toISOString(),
  notification_status: "disabled",
  ...over,
});

describe("file lead store (dev)", () => {
  it("upserts contacts by case-insensitive email and flags repeats per route", async () => {
    const store = createFileStore(path.join(dir, "leads.json"));
    const a = await store.submitEnquiry(rec());
    const b = await store.submitEnquiry(rec({ email: "ASHA@example.com", phone: "+91 90000 00000" }));
    const c = await store.submitEnquiry(rec({ route: "creative" }));

    expect(a.is_duplicate).toBe(false);
    expect(b).toMatchObject({ is_duplicate: true, duplicate_of: a.enquiry_id, contact_id: a.contact_id });
    expect(c.is_duplicate).toBe(false); // different route is a new enquiry

    const db = JSON.parse(await readFile(path.join(dir, "leads.json"), "utf8"));
    expect(db.contacts).toHaveLength(1);
    expect(db.contacts[0].phone).toBe("+91 90000 00000");
  });

  it("serialises concurrent writes without losing any", async () => {
    const store = createFileStore(path.join(dir, "leads.json"));
    await Promise.all(Array.from({ length: 20 }, (_, i) => store.submitEnquiry(rec({ email: `p${i}@example.com` }))));
    const db = JSON.parse(await readFile(path.join(dir, "leads.json"), "utf8"));
    expect(db.enquiries).toHaveLength(20);
  });

  it("records notification status and audit runs", async () => {
    const store = createFileStore(path.join(dir, "leads.json"));
    const { enquiry_id } = await store.submitEnquiry(rec());
    await store.setNotificationStatus(enquiry_id, "sent");
    const run = await store.saveAuditRun({ handle: "brand", mode: "manual", status: "manual_review", assessed_count: 0, overall_score: null, result: {} });
    expect(await store.auditRunExists(run.id)).toBe(true);
    expect(await store.auditRunExists("nope")).toBe(false);
    expect((await store.getAuditRun(run.id))?.handle).toBe("brand");
    expect(await store.getAuditRun("nope")).toBeNull();
    const db = JSON.parse(await readFile(path.join(dir, "leads.json"), "utf8"));
    expect(db.enquiries[0].notification_status).toBe("sent");
  });
});

describe("retention", () => {
  it("deletes only unused audits past 90 days and spam past 30", async () => {
    const file = path.join(dir, "leads.json");
    const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
    const audit = (id: string, age: number) => ({ id, handle: id, mode: "manual", status: "manual_review", assessed_count: 0, overall_score: null, result: {}, created_at: daysAgo(age) });
    const enquiry = (id: string, status: string, age: number, audit_run_id?: string) => ({ ...rec(), id, contact_id: "c", status, audit_run_id, created_at: daysAgo(age) });
    await writeFile(
      file,
      JSON.stringify({
        contacts: [],
        audit_runs: [audit("old-unused", 91), audit("old-used", 200), audit("recent", 89)],
        enquiries: [enquiry("old-spam", "spam", 31), enquiry("new-spam", "spam", 29), enquiry("old-real", "new", 400, "old-used")],
      }),
    );

    expect(await createFileStore(file).purgeExpired()).toEqual({ audit_runs_deleted: 1, spam_enquiries_deleted: 1 });
    const db = JSON.parse(await readFile(file, "utf8"));
    expect(db.audit_runs.map((r: { id: string }) => r.id)).toEqual(["old-used", "recent"]);
    expect(db.enquiries.map((e: { id: string }) => e.id)).toEqual(["new-spam", "old-real"]);
  });
});