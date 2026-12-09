import "server-only";
import { env } from "@/lib/env";

/**
 * What the audit can do right now. Lets the page describe itself truthfully:
 * `live` is true only when Meta credentials are configured, so public profiles can be read.
 */
export function auditCapabilities() {
  return { live: Boolean(env.metaGraph) };
}
