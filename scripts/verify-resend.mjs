// Checks that email alerts are wired up, by sending ONE clearly-marked test email to the audit owner.
//   node scripts/verify-resend.mjs
// Reads RESEND_API_KEY, NOTIFY_FROM and OWNER_AUDIT_EMAIL (or OWNER_GROWTH_EMAIL) from .env.local or the environment.
// It never prints the API key. Run it once after you add the keys; it sends exactly one email.
import { readFileSync, existsSync } from "node:fs";

const fromFile = existsSync(".env.local")
  ? Object.fromEntries(
      readFileSync(".env.local", "utf8")
        .split(/\r?\n/)
        .map((l) => l.match(/^\s*([A-Z_]+)\s*=(.*)$/))
        .filter(Boolean)
        .map((m) => [m[1], m[2].trim().replace(/^["']|["']$/g, "")]),
    )
  : {};
const get = (k) => process.env[k] || fromFile[k] || "";

const key = get("RESEND_API_KEY");
const from = get("NOTIFY_FROM");
const to = (get("OWNER_AUDIT_EMAIL") || get("OWNER_GROWTH_EMAIL") || get("OWNER_CREATIVE_EMAIL")).split(",").map((s) => s.trim()).filter(Boolean);

const missing = [!key && "RESEND_API_KEY", !from && "NOTIFY_FROM", !to.length && "OWNER_AUDIT_EMAIL (or another OWNER_*_EMAIL)"].filter(Boolean);
if (missing.length) {
  console.log(`Not configured yet. Missing: ${missing.join(", ")}.\nSee docs/BACKEND.md → "Email alerts".`);
  process.exit(2);
}

const res = await fetch("https://api.resend.com/emails", {
  method: "POST",
  headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    from,
    to,
    subject: "[TEST] NNUTS website email alerts are wired up",
    text: "This is a one-off test from scripts/verify-resend.mjs. If you can read it, enquiry alerts will reach this inbox.",
  }),
  signal: AbortSignal.timeout(10_000),
}).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));

const body = await res.text();
if (res.ok) {
  console.log(`PASS  Resend accepted the test email for ${to.join(", ")}. Check the inbox (and spam) to confirm delivery.`);
} else {
  console.log(`FAIL  Resend returned HTTP ${res.status}: ${body.slice(0, 300)}`);
  if (/domain.*not verified|verify a domain|only send testing emails/i.test(body)) {
    console.log("Hint: the From domain isn't verified yet. Until it is, Resend only lets onboarding@resend.dev send, and only to the Resend account's own email.");
  }
  process.exit(1);
}
