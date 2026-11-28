import "server-only";
import { env } from "@/lib/env";
import { createFileStore } from "./file";
import { createSupabaseStore } from "./supabase";
import { StoreUnavailableError, type LeadStore } from "./types";

let cached: LeadStore | null = null;

/**
 * Supabase when configured. File store in development only.
 * In production without Supabase we refuse (503) rather than silently lose leads.
 */
export function getLeadStore(): LeadStore {
  if (cached) return cached;
  const supabase = env.supabase;
  if (supabase) return (cached = createSupabaseStore(supabase));
  if (!env.isProduction) return (cached = createFileStore());
  throw new StoreUnavailableError("Lead storage is not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
}

export { StoreUnavailableError } from "./types";
export type * from "./types";
