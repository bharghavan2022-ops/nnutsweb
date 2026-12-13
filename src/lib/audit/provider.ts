import "server-only";
import { env } from "@/lib/env";

/** Public fields Meta's Business Discovery API returns for professional accounts. */
export interface PublicProfile {
  username: string;
  name?: string;
  biography?: string;
  website?: string;
  profile_picture_url?: string;
  followers_count?: number;
  media_count?: number;
  media: PublicMedia[];
}

export interface PublicMedia {
  timestamp: string;
  media_type?: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  media_product_type?: string; // FEED | REELS | ...
  caption?: string;
  like_count?: number; // omitted when the owner hides like counts
  comments_count?: number;
}

export type FetchOutcome =
  | { kind: "ok"; profile: PublicProfile }
  | { kind: "unavailable" } // provider not configured → manual review
  | { kind: "not_found_or_ineligible" } // missing, private, or personal (non-professional) account
  | { kind: "error"; message: string };

const FIELDS =
  "username,name,biography,website,profile_picture_url,followers_count,media_count," +
  "media.limit(24){timestamp,media_type,media_product_type,caption,like_count,comments_count}";

/**
 * Business Discovery lets NNUTS' own connected Instagram professional account read
 * the *public* profile of another professional account. Personal and private accounts
 * are not available — the API reports them as errors, which we surface honestly.
 */
export async function fetchPublicProfile(handle: string): Promise<FetchOutcome> {
  const meta = env.metaGraph;
  if (!meta) return { kind: "unavailable" };

  const url = new URL(`https://graph.facebook.com/${meta.version}/${meta.accountId}`);
  url.searchParams.set("fields", `business_discovery.username(${handle}){${FIELDS}}`);

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${meta.token}` },
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    const body = (await res.json()) as {
      business_discovery?: Omit<PublicProfile, "media"> & { media?: { data?: PublicMedia[] } };
      error?: { code?: number; error_subcode?: number; message?: string };
    };

    if (body.error) {
      // 110 / 2207013 / 100: user not found, not a professional account, or not accessible.
      // 100 with subcode 33 is different: our own account ID or permissions are wrong, and
      // telling the visitor their profile is private would be false.
      if (body.error.error_subcode !== 33 && ([100, 110].includes(body.error.code ?? -1) || body.error.error_subcode === 2207013)) {
        return { kind: "not_found_or_ineligible" };
      }
      // 4, 17, 32, 613: rate limited — treat as temporarily unavailable.
      if ([4, 17, 32, 613].includes(body.error.code ?? -1)) return { kind: "unavailable" };
      return { kind: "error", message: body.error.message ?? "Graph API error" };
    }
    if (!body.business_discovery) return { kind: "not_found_or_ineligible" };

    const { media, ...rest } = body.business_discovery;
    return { kind: "ok", profile: { ...rest, media: media?.data ?? [] } };
  } catch (err) {
    return { kind: "error", message: err instanceof Error ? err.message : "Network error" };
  }
}
