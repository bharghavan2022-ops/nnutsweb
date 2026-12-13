// Checks that the Meta credentials can read a public Instagram profile, which is what
// turns the 9X Audit from self-check into live measurement.
//   node scripts/verify-meta.mjs yourhandle
// Reads META_GRAPH_ACCESS_TOKEN and META_IG_BUSINESS_ACCOUNT_ID from .env.local or the
// environment. Read-only, and it never prints the token.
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

const token = get("META_GRAPH_ACCESS_TOKEN");
const account = get("META_IG_BUSINESS_ACCOUNT_ID");
const version = get("META_GRAPH_API_VERSION") || "v23.0";
const handle = (process.argv[2] || "").replace(/^@/, "");

const missing = [!token && "META_GRAPH_ACCESS_TOKEN", !account && "META_IG_BUSINESS_ACCOUNT_ID"].filter(Boolean);
if (missing.length || !/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
  console.log(missing.length ? `Not configured yet. Missing: ${missing.join(", ")}.` : "Usage: node scripts/verify-meta.mjs yourhandle");
  process.exit(2);
}

// Same fields the site requests (src/lib/audit/provider.ts).
const url = new URL(`https://graph.facebook.com/${version}/${account}`);
url.searchParams.set(
  "fields",
  `business_discovery.username(${handle}){username,name,biography,website,profile_picture_url,followers_count,media_count,media.limit(24){timestamp,media_type,media_product_type,caption,like_count,comments_count}}`,
);

const body = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10_000) })
  .then((r) => r.json())
  .catch((e) => ({ error: { message: String(e) } }));

const found = body.business_discovery;
if (!found) {
  const e = body.error ?? {};
  console.log(`FAIL  code ${e.code ?? "?"} / ${e.error_subcode ?? "-"}: ${e.message ?? "no data returned"}`);
  process.exit(1);
}
console.log(`PASS  Read @${found.username}: ${found.followers_count ?? "?"} followers, ${found.media?.data?.length ?? 0} recent posts.`);
