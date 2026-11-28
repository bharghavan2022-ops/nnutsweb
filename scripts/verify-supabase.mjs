#!/usr/bin/env node
/**
 * Verifies a live Supabase project against the lead schema, then removes its test data.
 *
 *   node scripts/verify-supabase.mjs                         # database checks only
 *   node scripts/verify-supabase.mjs http://localhost:3000   # + submit through the running app's API
 *
 * Reads .env.local. Never prints keys. Every row it creates uses an @example.com address
 * and is deleted at the end, even when a check fails.
 */
import { readFileSync } from "node:fs";

function loadEnv(file) {
  try {
    for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* optional */
  }
}
loadEnv(".env.local");

const URL_ = process.env.SUPABASE_URL?.replace(/\/$/, "");
const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const ANON = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
const APP = process.argv[2];

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  → ${detail}`}`);
};

if (!URL_ || !KEY) {
  console.error("SUPABASE_URL and SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY) must be set in .env.local");
  process.exit(1);
}
check("SUPABASE_URL looks like a Supabase project URL", /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(URL_), URL_);

async function rest(path, { key = KEY, ...init } = {}) {
  const res = await fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    // sb_ keys go on `apikey` only; legacy JWT keys (eyJ…) also need the Bearer header.
    headers: { apikey: key, ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}), "Content-Type": "application/json", ...init.headers },
  });
  const text = await res.text();
  let body;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { status: res.status, body };
}

const stamp = Date.now();
const email = `verify+${stamp}@example.com`;
const createdAuditRuns = [];

try {
  // 1. Schema present
  for (const t of ["contacts", "enquiries", "audit_runs", "lead_pipeline"]) {
    const r = await rest(`${t}?select=*&limit=1`);
    check(`${t} reachable with service key`, r.status === 200, `${r.status} ${JSON.stringify(r.body).slice(0, 160)}`);
  }

  // 2. Audit run insert
  const ar = await rest("audit_runs?select=id", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ handle: `verify${stamp}`, mode: "manual", status: "manual_review", assessed_count: 0, result: {} }),
  });
  const runId = ar.body?.[0]?.id;
  if (runId) createdAuditRuns.push(runId);
  check("audit_runs insert", ar.status === 201 && runId, `${ar.status} ${JSON.stringify(ar.body).slice(0, 160)}`);

  // 3. submit_enquiry + duplicate detection
  const record = {
    route: "growth", name: "Verify Script", email, brand: "Verify Co", service_type: "Other",
    requirement: "Schema verification", budget_range: "Not sure yet", timeline: "Flexible",
    consent_at: new Date().toISOString(), utm_campaign: "verify", page_path: "/verify",
    notification_status: "disabled", audit_run_id: runId,
  };
  const first = await rest("rpc/submit_enquiry", { method: "POST", body: JSON.stringify({ p: record }) });
  check("submit_enquiry creates enquiry", first.status === 200 && first.body?.enquiry_id && first.body.is_duplicate === false, `${first.status} ${JSON.stringify(first.body).slice(0, 200)}`);
  const second = await rest("rpc/submit_enquiry", { method: "POST", body: JSON.stringify({ p: { ...record, email: email.toUpperCase() } }) });
  check("repeat (case-insensitive email) flagged as duplicate", second.body?.is_duplicate === true && second.body?.duplicate_of === first.body?.enquiry_id && second.body?.contact_id === first.body?.contact_id, JSON.stringify(second.body));

  // 4. Notification status update
  const patch = await rest(`enquiries?id=eq.${first.body?.enquiry_id}`, { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ notification_status: "sent" }) });
  check("notification_status update", patch.status === 204, `${patch.status}`);

  const pipe = await rest(`lead_pipeline?email=eq.${encodeURIComponent(email)}&select=email,utm_campaign,is_duplicate`);
  check("lead_pipeline view shows both rows", Array.isArray(pipe.body) && pipe.body.length === 2, JSON.stringify(pipe.body));

  // 5. Public (anon) key must see nothing
  if (ANON) {
    const a1 = await rest("enquiries?select=id&limit=1", { key: ANON });
    check("anon key cannot read enquiries", a1.status !== 200 || (Array.isArray(a1.body) && a1.body.length === 0), JSON.stringify(a1.body).slice(0, 120));
    const a2 = await rest("lead_pipeline?select=email&limit=1", { key: ANON });
    check("anon key cannot read lead_pipeline", a2.status !== 200 || (Array.isArray(a2.body) && a2.body.length === 0), JSON.stringify(a2.body).slice(0, 120));
    const a3 = await rest("rpc/submit_enquiry", { key: ANON, method: "POST", body: JSON.stringify({ p: record }) });
    check("anon key cannot call submit_enquiry", a3.status === 401 || a3.status === 403 || a3.status === 404, `${a3.status}`);
  } else {
    console.log("SKIP  anon-key lockdown checks (set SUPABASE_ANON_KEY in .env.local to run them)");
  }

  // 6. Through the running app
  if (APP) {
    const appEmail = `verify+app${stamp}@example.com`;
    const health = await fetch(`${APP}/api/health`).then((r) => r.json()).catch(() => null);
    check("app /api/health reports supabase store", health?.store === "supabase" && health?.ok === true, JSON.stringify(health));
    const res = await fetch(`${APP}/api/enquiries`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: APP },
      body: JSON.stringify({
        route: "creative", name: "Verify App", email: appEmail, brand: "Verify Co", consent: true,
        service_type: "Product shoot", requirement: "End-to-end check", budget_range: "Not sure yet", timeline: "Flexible",
        brief: "Automated verification submission. Safe to ignore; deleted immediately.",
        attribution: { utm_source: "verify", page_path: "/verify" },
        form_started_at: Date.now() - 20_000, company_website: "",
      }),
    });
    const body = await res.json().catch(() => null);
    check("app POST /api/enquiries → 201", res.status === 201 && body?.ok, `${res.status} ${JSON.stringify(body)}`);
    const row = await rest(`lead_pipeline?email=eq.${encodeURIComponent(appEmail)}&select=route,utm_source,notification_status`);
    check("app submission landed in Supabase", row.body?.[0]?.route === "creative" && row.body[0].utm_source === "verify", JSON.stringify(row.body));
  }
} finally {
  // Cleanup: contacts cascade to enquiries.
  const del = await rest(`contacts?email=like.verify%2B*${stamp}%40example.com`, { method: "DELETE", headers: { Prefer: "return=representation" } });
  for (const id of createdAuditRuns) await rest(`audit_runs?id=eq.${id}`, { method: "DELETE" });
  console.log(`\ncleanup: removed ${Array.isArray(del.body) ? del.body.length : 0} test contact(s) and ${createdAuditRuns.length} audit run(s)`);
}

const passed = results.filter(Boolean).length;
console.log(`${passed}/${results.length} passed`);
process.exit(passed === results.length ? 0 : 1);
