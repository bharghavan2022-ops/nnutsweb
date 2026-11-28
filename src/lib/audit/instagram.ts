/**
 * Normalise whatever a visitor pastes into an Instagram handle.
 * Accepts: "@brand", "brand", "instagram.com/brand", "https://www.instagram.com/brand/?igsh=…".
 * Rejects post/reel/story links and Instagram's reserved paths.
 */

const RESERVED = new Set([
  "p", "reel", "reels", "stories", "explore", "accounts", "direct", "tv", "about", "legal",
  "developer", "privacy", "terms", "web", "emails", "challenge", "graphql", "api",
]);

const HANDLE = /^(?!.*\.\.)(?!\.)(?!.*\.$)[a-z0-9._]{1,30}$/;

export type ParseResult = { ok: true; handle: string } | { ok: false; error: string };

export function parseInstagramProfile(raw: string): ParseResult {
  const input = raw.trim();
  if (!input) return { ok: false, error: "Paste your Instagram profile link or @handle." };

  let candidate: string;
  if (/instagram\.com|instagr\.am|^https?:\/\//i.test(input)) {
    let url: URL;
    try {
      url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    } catch {
      return { ok: false, error: "That doesn't look like a valid link." };
    }
    const host = url.hostname.toLowerCase().replace(/^(www\.|m\.)/, "");
    if (host !== "instagram.com" && host !== "instagr.am") {
      return { ok: false, error: "Please paste an instagram.com profile link." };
    }
    const segments = url.pathname.split("/").filter(Boolean);
    if (segments.length === 0) return { ok: false, error: "That link has no profile in it." };
    if (RESERVED.has(segments[0].toLowerCase()) || segments.length > 1) {
      return { ok: false, error: "That's a post or page link. Paste the profile link (instagram.com/yourbrand)." };
    }
    candidate = segments[0];
  } else {
    candidate = input.replace(/^@/, "");
  }

  const handle = candidate.toLowerCase();
  if (!HANDLE.test(handle) || RESERVED.has(handle)) {
    return { ok: false, error: "That isn't a valid Instagram username." };
  }
  return { ok: true, handle };
}
