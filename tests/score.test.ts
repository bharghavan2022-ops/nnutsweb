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
    for (const key of ["positioning", "visual_identity", "content_quality"]) {
      expect(v.dimensions.find((d) => d.key === key)?.status).toBe("not_assessed");
    }
  });

  it("scores conversion from visible signals only, and says so", () => {
    const v = scoreProfile({ ...strongProfile, biography: "Ceramics for modern kitchens. Order on WhatsApp ↓" }, NOW);
    const conv = v.dimensions.find((d) => d.key === "conversion");
    expect(conv?.status).toBe("assessed");
    expect(conv?.status === "assessed" && conv.signals.join(" ")).toMatch(/Leads and sales aren't visible/);
  });

  it("measures cadence over the span the fetched posts cover, not the whole window", () => {
    // 24 posts in the last 24 days is ~7 a week. Dividing by 90 days would call it ~1.9.
    const busy = scoreProfile({ ...strongProfile, media: posts(24, 1) }, NOW);
    const c = busy.dimensions.find((d) => d.key === "consistency");
    expect(c?.status === "assessed" && c.score).toBe(95);
  });

  it("uses the median, so one viral post can't flatter the engagement score", () => {
    const media = posts(12, 3, { like_count: 20, comments_count: 0 });
    media[0] = { ...media[0], like_count: 50_000 };
    const v = scoreProfile({ ...strongProfile, media }, NOW);
    const e = v.dimensions.find((d) => d.key === "engagement");
    expect(e?.status === "assessed" && e.score).toBeLessThan(50);
    expect(v.insights.join(" ")).toMatch(/One post accounts for/);
  });

  it("reports which format works best on the account's own posts, without a benchmark", () => {
    const media = posts(18, 3).map((m, i) => ({
      ...m,
      media_type: i % 2 ? ("CAROUSEL_ALBUM" as const) : ("IMAGE" as const),
      media_product_type: "FEED",
      like_count: i % 2 ? 400 : 100,
      comments_count: 0,
    }));
    const v = scoreProfile({ ...strongProfile, media }, NOW);
    expect(v.insights.join(" ")).toMatch(/carousels average about 4\.0× the interactions of single images/);
  });

  it("orders actions by impact, then effort, with at most two per area", () => {
    const v = scoreProfile({ username: "bare", followers_count: 900, media_count: 3, media: [] }, NOW);
    expect(v.actions.length).toBeGreaterThan(0);
    for (let i = 1; i < v.actions.length; i++) expect(v.actions[i - 1].impact).toBeGreaterThanOrEqual(v.actions[i].impact);
    const perArea = new Map<string, number>();
    for (const a of v.actions) perArea.set(a.dimension, (perArea.get(a.dimension) ?? 0) + 1);
    expect(Math.max(...perArea.values())).toBeLessThanOrEqual(2);
    expect(v.actions.every((a) => a.why && a.how)).toBe(true);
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
