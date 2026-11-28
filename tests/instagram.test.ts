import { describe, expect, it } from "vitest";
import { parseInstagramProfile } from "@/lib/audit/instagram";

describe("parseInstagramProfile", () => {
  it.each([
    ["@nnuts.media", "nnuts.media"],
    ["NNUTS_Media", "nnuts_media"],
    ["instagram.com/brand", "brand"],
    ["https://www.instagram.com/brand/", "brand"],
    ["https://instagram.com/brand?igsh=abc123", "brand"],
    ["m.instagram.com/brand", "brand"],
  ])("accepts %s", (input, handle) => {
    expect(parseInstagramProfile(input)).toEqual({ ok: true, handle });
  });

  it.each([
    "",
    "https://www.instagram.com/p/Cxyz123/",
    "https://www.instagram.com/reel/abc/",
    "https://www.instagram.com/brand/tagged/",
    "https://facebook.com/brand",
    "instagram.com/explore",
    ".brand",
    "brand.",
    "bra..nd",
    "this_handle_is_way_too_long_to_be_valid",
    "bad handle",
  ])("rejects %j", (input) => {
    expect(parseInstagramProfile(input).ok).toBe(false);
  });
});
