import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { RETENTION_DAYS, type AuditRunRecord, type EnquiryRecord, type LeadStore } from "./types";

/**
 * Development-only store: a JSON file at ./.data/leads.json that mirrors the
 * Supabase semantics (contact upsert by email, 30-day duplicate flagging).
 * Never used in production — see store/index.ts.
 */

interface Db {
  contacts: { id: string; email: string; name: string; phone?: string; brand?: string; created_at: string }[];
  enquiries: (Omit<EnquiryRecord, "notification_status"> & {
    id: string;
    contact_id: string;
    is_duplicate: boolean;
    duplicate_of: string | null;
    status: string;
    created_at: string;
    notification_status: string;
  })[];
  audit_runs: (AuditRunRecord & { id: string; created_at: string })[];
}

const DUPLICATE_WINDOW_MS = 30 * 24 * 60 * 60_000;

export function createFileStore(file = path.join(/*turbopackIgnore: true*/ process.cwd(), ".data", "leads.json")): LeadStore {
  // Serialise all writes through one promise chain so concurrent requests can't clobber the file.
  let queue: Promise<unknown> = Promise.resolve();
  const withDb = <T>(fn: (db: Db) => T | Promise<T>): Promise<T> => {
    const run = queue.then(async () => {
      const db = await load();
      const result = await fn(db);
      await save(db);
      return result;
    });
    queue = run.catch(() => undefined);
    return run;
  };

  async function load(): Promise<Db> {
    try {
      return JSON.parse(await readFile(/*turbopackIgnore: true*/ file, "utf8")) as Db;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return { contacts: [], enquiries: [], audit_runs: [] };
      throw err;
    }
  }

  async function save(db: Db) {
    await mkdir(/*turbopackIgnore: true*/ path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    await writeFile(/*turbopackIgnore: true*/ tmp, JSON.stringify(db, null, 2));
    await rename(/*turbopackIgnore: true*/ tmp, /*turbopackIgnore: true*/ file);
  }

  return {
    kind: "file",

    submitEnquiry(record) {
      return withDb((db) => {
        const now = new Date();
        const email = record.email.toLowerCase();
        let contact = db.contacts.find((c) => c.email === email);
        if (contact) {
          contact.name = record.name;
          contact.phone = record.phone ?? contact.phone;
          contact.brand = record.brand ?? contact.brand;
        } else {
          contact = { id: randomUUID(), email, name: record.name, phone: record.phone, brand: record.brand, created_at: now.toISOString() };
          db.contacts.push(contact);
        }

        const contactId = contact.id;
        const prior = db.enquiries
          .filter(
            (e) =>
              e.contact_id === contactId &&
              e.route === record.route &&
              !e.is_duplicate &&
              now.getTime() - Date.parse(e.created_at) < DUPLICATE_WINDOW_MS,
          )
          .at(-1);

        const id = randomUUID();
        db.enquiries.push({
          ...record,
          id,
          contact_id: contactId,
          is_duplicate: Boolean(prior),
          duplicate_of: prior?.id ?? null,
          status: "new",
          created_at: now.toISOString(),
        });
        return { enquiry_id: id, contact_id: contactId, is_duplicate: Boolean(prior), duplicate_of: prior?.id ?? null };
      });
    },

    setNotificationStatus(enquiryId, status) {
      return withDb((db) => {
        const e = db.enquiries.find((x) => x.id === enquiryId);
        if (e) e.notification_status = status;
      });
    },

    saveAuditRun(run) {
      return withDb((db) => {
        const id = randomUUID();
        db.audit_runs.push({ ...run, id, created_at: new Date().toISOString() });
        return { id };
      });
    },

    async auditRunExists(id) {
      return (await load()).audit_runs.some((r) => r.id === id);
    },

    async getAuditRun(id) {
      return (await load()).audit_runs.find((r) => r.id === id) ?? null;
    },

    purgeExpired() {
      return withDb((db) => {
        const older = (iso: string, days: number) => Date.now() - Date.parse(iso) > days * 86_400_000;
        const audits = db.audit_runs.length;
        db.audit_runs = db.audit_runs.filter(
          (r) => !older(r.created_at, RETENTION_DAYS.unusedAudit) || db.enquiries.some((e) => e.audit_run_id === r.id),
        );
        const enquiries = db.enquiries.length;
        db.enquiries = db.enquiries.filter((e) => e.status !== "spam" || !older(e.created_at, RETENTION_DAYS.spamEnquiry));
        return { audit_runs_deleted: audits - db.audit_runs.length, spam_enquiries_deleted: enquiries - db.enquiries.length };
      });
    },

    async ping() {
      return true;
    },
  };
}
