import "server-only";
import { siteOrigin } from "@/content/site";

/**
 * Server-side configuration. Read lazily so tests can set process.env first.
 * Each integration reports whether it is configured; callers decide how to degrade.
 */

const read = (key: string): string | undefined => {
  const value = process.env[key]?.trim();
  return value ? value : undefined;
};

const list = (key: string): string[] =>
  (read(key) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const env = {
  get isProduction() {
    return process.env.NODE_ENV === "production";
  },
  get siteUrl() {
    return read("SITE_URL") ?? siteOrigin();
  },
  get ipHashSalt() {
    return read("IP_HASH_SALT") ?? "dev-only-salt";
  },
  get supabase() {
    const url = read("SUPABASE_URL");
    // Supabase's dashboard now calls it the "secret key"; the legacy name still works.
    const key = read("SUPABASE_SECRET_KEY") ?? read("SUPABASE_SERVICE_ROLE_KEY");
    return url && key ? { url: url.replace(/\/$/, ""), key } : null;
  },
  get resend() {
    const apiKey = read("RESEND_API_KEY");
    const from = read("NOTIFY_FROM");
    return apiKey && from ? { apiKey, from } : null;
  },
  get owners() {
    return {
      growth: list("OWNER_GROWTH_EMAIL"),
      creative: list("OWNER_CREATIVE_EMAIL"),
      audit: list("OWNER_AUDIT_EMAIL"),
    };
  },
  /** Acknowledgement email to the enquirer (on by default when Resend is configured). */
  get sendAcknowledgement() {
    return read("SEND_ACKNOWLEDGEMENT") !== "false";
  },
  get turnstileSecret() {
    return read("TURNSTILE_SECRET_KEY");
  },
  get metaGraph() {
    const token = read("META_GRAPH_ACCESS_TOKEN");
    const accountId = read("META_IG_BUSINESS_ACCOUNT_ID");
    return token && accountId
      ? { token, accountId, version: read("META_GRAPH_API_VERSION") ?? "v23.0" }
      : null;
  },
};
