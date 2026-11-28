import { describe, expect, it } from "vitest";
import type { PublicMedia, PublicProfile } from "@/lib/audit/provider";
import { MIN_ASSESSED_FOR_SCORE } from "@/lib/audit/rubric";
import { manualReviewVerdict, scoreProfile } from "@/lib/audit/score";

const NOW = new Date("2026-11-27T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

function posts(n: number, everyDays: number, extra: Partial<PublicMedia> = {}): PublicMedia[] {
  return Array.from({ length: n }, (_, i) => ({
    timestamp: daysAgo(i * everyDays),
    media_type: i % 3 === 0 ? "VIDEO" : i % 3 === 1 ? "CAROUSEL_ALBUM" : "IMAGE",
    media_product_type: i % 3 === 0 ? "REELS" : "FEED",
    caption: "A substantive caption that explains the post and invites people to act.",
    like_count: 300,
    comments_count: 20,
    ...extra,
  }));
}

const strongProfile: PublicProfile = {
  username: "brand",
  name: "Brand Co",
  biography: "Handmade ceramics for modern kitchens. Studio in Bengaluru. Shop the new collection ↓",
  website: "https://brand.example",
  profile_picture_url: "https://cdn.example/p.jpg",
  followers_count: 8000,
  media_count: 240,
  media: posts(24, 3),
};

describe("scoreProfile", () => {
  it("never publishes an overall score below the coverage threshold", () => {
    const v = scoreProfile(strongProfile, NOW);
    expect(v.assessed_count).toBeLessThan(MIN_ASSESSED_FOR_SCORE);
    expect(v.status).toBe("limited");
    expect(v.overall_score).toBeNull();
  });

  it("marks human-judgement dimensions as not assessed", () => {
    const v = scoreProfile(strongProfile, NOW);
    for (const key of ["positioning", "visual_identity", "content_quality", "conversion"]) {
      expect(v.dimensions.find((d) => d.key === key)?.status).toBe("not_assessed");
    }
  });

  it("finds strengths in a strong profile and caps lists at three", () => {
    const v = scoreProfile(strongProfile, NOW);
    expect(v.strengths.length).toBeGreaterThan(0);
    expect(v.strengths.length).toBeLessThanOrEqual(3);
    expect(v.opportunities.length).toBeLessThanOrEqual(3);
  });

  it("does not invent strengths for a weak profile", () => {
    const v = scoreProfile(
      { username: "weak", followers_count: 5000, media_count: 30, media: posts(10, 20, { like_count: 5, comments_count: 0, caption: "", media_type: "IMAGE", media_product_type: "FEED" }) },
      NOW,
    );
    expect(v.strengths).toEqual([]);
    expect(v.opportunities).toHaveLength(3);
  });

  it("refuses to assess engagement when likes are hidden", () => {
    const v = scoreProfile({ ...strongProfile, media: posts(24, 3, { like_count: undefined }) }, NOW);
    const eng = v.dimensions.find((d) => d.key === "engagement");
    expect(eng?.status).toBe("not_assessed");
  });

  it("flags inactivity", () => {
    const v = scoreProfile({ ...strongProfile, media: posts(24, 30).map((m) => ({ ...m, timestamp: daysAgo(200) })) }, NOW);
    const c = v.dimensions.find((d) => d.key === "consistency");
    expect(c?.status === "assessed" && c.score).toBeLessThan(30);
  });
});

describe("manualReviewVerdict", () => {
  it("scores nothing and claims nothing", () => {
    const v = manualReviewVerdict("brand", NOW);
    expect(v.overall_score).toBeNull();
    expect(v.strengths).toEqual([]);
    expect(v.dimensions.every((d) => d.status === "not_assessed")).toBe(true);
  });
});
