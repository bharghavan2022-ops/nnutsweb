import { describe, expect, it } from "vitest";
import type { PublicProfile } from "@/lib/audit/provider";
import { DIMENSIONS, MIN_ASSESSED_FOR_SCORE, SELF_CHECK, SCORED_DIMENSIONS } from "@/lib/audit/rubric";
import { manualReviewVerdict, scoreProfile } from "@/lib/audit/score";
import { liveScore, parseAnswers, scoreSelfCheck, type Answers } from "@/lib/audit/selfcheck";

const NOW = new Date("2026-12-09T12:00:00Z");

/** Best answer to every question (or worst), optionally limited to some areas. */
function answers(which: "best" | "worst", only?: string[]): Answers {
  const out: Answers = {};
  for (const q of SELF_CHECK) {
    if (only && !only.includes(q.dimension)) continue;
    if (q.type === "multi") out[q.id] = which === "best" ? q.options.map((o) => o.id) : [];
    else {
      const sorted = [...q.options].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
      out[q.id] = (which === "best" ? sorted[0] : sorted[sorted.length - 1]).id;
    }
  }
  return out;
}

const profile: PublicProfile = {
  username: "brand",
  name: "Brand Co",
  biography: "Handmade ceramics for modern kitchens. Studio in Chennai. Order on WhatsApp ↓",
  website: "https://brand.example",
  profile_picture_url: "https://cdn.example/p.jpg",
  followers_count: 5000,
  media_count: 100,
  media: Array.from({ length: 24 }, (_, i) => ({
    timestamp: new Date(NOW.getTime() - i * 3 * 86_400_000).toISOString(),
    media_type: (["VIDEO", "CAROUSEL_ALBUM", "IMAGE"] as const)[i % 3],
    media_product_type: i % 3 === 0 ? "REELS" : "FEED",
    caption: "A substantive caption that explains the post. Order on WhatsApp today.",
    like_count: 200,
    comments_count: 10,
  })),
};

describe("question bank", () => {
  it("has unique ids and every area except Growth has questions", () => {
    expect(new Set(SELF_CHECK.map((q) => q.id)).size).toBe(SELF_CHECK.length);
    for (const d of SCORED_DIMENSIONS) expect(SELF_CHECK.some((q) => q.dimension === d.key)).toBe(true);
    expect(SELF_CHECK.some((q) => q.dimension === ("growth" as never))).toBe(false);
  });

  it("scores single-choice options 0–100 and gives every gap an actionable fix", () => {
    for (const q of SELF_CHECK.filter((q) => q.type === "single")) {
      expect(q.options.every((o) => typeof o.score === "number" && o.score >= 0 && o.score <= 100)).toBe(true);
      if (q.options.some((o) => (o.score ?? 0) < 70)) expect(q.gap?.how).toBeTruthy();
    }
  });
});

describe("parseAnswers", () => {
  it("accepts valid answers and empty input", () => {
    expect(parseAnswers(undefined)).toEqual({ ok: true, answers: {} });
    expect(parseAnswers(answers("best")).ok).toBe(true);
  });

  it("rejects unknown questions, unknown options and wrong shapes", () => {
    expect(parseAnswers({ nope: "x" }).ok).toBe(false);
    expect(parseAnswers({ pos_stranger: "bogus" }).ok).toBe(false);
    expect(parseAnswers({ pos_stranger: ["yes"] }).ok).toBe(false);
    expect(parseAnswers({ pos_bio: "offer" }).ok).toBe(false);
    expect(parseAnswers({ pos_bio: ["offer", "bogus"] }).ok).toBe(false);
    expect(parseAnswers([]).ok).toBe(false);
  });

  it("de-duplicates multi-choice ticks so they can't inflate a score", () => {
    const r = parseAnswers({ pos_bio: ["offer", "offer", "offer", "offer"] });
    expect(r.ok && r.answers.pos_bio).toEqual(["offer"]);
  });
});

describe("scoreSelfCheck", () => {
  it("scores 100 for the best answers and low for the worst", () => {
    expect(scoreSelfCheck("visual_identity", answers("best"))?.score).toBe(100);
    expect(scoreSelfCheck("visual_identity", answers("worst"))?.score).toBeLessThan(25);
  });

  it("scores an area only when every one of its questions is answered", () => {
    const partial = { pos_stranger: "yes" };
    expect(scoreSelfCheck("positioning", partial)).toBeNull();
    expect(scoreSelfCheck("positioning", { ...partial, pos_bio: ["offer"] })).not.toBeNull();
  });

  it("raises actions only for the gaps", () => {
    expect(scoreSelfCheck("conversion", answers("best"))?.actions).toEqual([]);
    expect(scoreSelfCheck("conversion", answers("worst"))?.actions.length).toBeGreaterThan(0);
  });
});

describe("verdicts with self-check", () => {
  it("builds a fully self-reported scorecard when Instagram can't be read", () => {
    const v = manualReviewVerdict("brand", NOW, answers("best"));
    expect(v.status).toBe("assessed");
    expect(v.overall_score).toBe(100);
    expect(v.basis).toEqual({ measured: 0, self_reported: SCORED_DIMENSIONS.length });
    expect(v.band?.label).toBe("Strong");
    expect(v.disclaimer).toMatch(/Nothing here was read from Instagram/);
    for (const d of v.dimensions) if (d.status === "assessed") expect(d.evidence).toBe("self_reported");
  });

  it("still claims nothing when no answers are given", () => {
    const v = manualReviewVerdict("brand", NOW, {});
    expect(v.status).toBe("manual_review");
    expect(v.overall_score).toBeNull();
    expect(v.band).toBeNull();
    expect(v.actions).toEqual([]);
  });

  it("withholds the overall score until enough areas are covered, even with some answers", () => {
    const v = manualReviewVerdict("brand", NOW, answers("best", ["positioning", "conversion"]));
    expect(v.assessed_count).toBe(2);
    expect(v.assessed_count).toBeLessThan(MIN_ASSESSED_FOR_SCORE);
    expect(v.overall_score).toBeNull();
    expect(v.status).toBe("limited");
  });

  it("completes a measured-but-limited verdict with answers, and keeps the sources apart", () => {
    const measuredOnly = scoreProfile(profile, NOW);
    expect(measuredOnly.overall_score).toBeNull();

    const v = scoreProfile(profile, NOW, answers("best", ["positioning", "visual_identity", "content_quality"]));
    expect(v.overall_score).not.toBeNull();
    expect(v.basis.measured).toBeGreaterThanOrEqual(5);
    expect(v.basis.self_reported).toBe(3);
    expect(v.disclaimer).toMatch(/Measured.*Self-reported/s);
  });

  it("never lets self-reported answers override a measured area", () => {
    const worstEverywhere = scoreProfile(profile, NOW, answers("worst"));
    const measured = scoreProfile(profile, NOW);
    for (const key of ["optimisation", "consistency", "engagement", "content_strategy", "conversion"] as const) {
      const a = worstEverywhere.dimensions.find((d) => d.key === key);
      const b = measured.dimensions.find((d) => d.key === key);
      expect(a).toEqual(b);
      expect(a?.status === "assessed" && a.evidence).toBe("measured");
    }
  });

  it("tags every action with where it came from", () => {
    const v = manualReviewVerdict("brand", NOW, answers("worst"));
    expect(v.actions.length).toBeGreaterThan(0);
    expect(v.actions.every((a) => a.evidence === "self_reported")).toBe(true);
    expect(v.actions.length).toBeLessThanOrEqual(8);
  });

  it("only publishes a band when there is an overall score", () => {
    for (const v of [scoreProfile(profile, NOW), manualReviewVerdict("b", NOW), manualReviewVerdict("b", NOW, answers("worst"))]) {
      expect(v.band === null).toBe(v.overall_score === null);
    }
    expect(DIMENSIONS.length).toBe(9);
  });
});

describe("liveScore", () => {
  const every = (pick: "first" | "last"): Answers =>
    Object.fromEntries(
      SELF_CHECK.map((q) => {
        const o = pick === "first" ? q.options[0] : q.options[q.options.length - 1];
        return [q.id, q.type === "single" ? o.id : pick === "first" ? q.options.map((x) => x.id) : []];
      }),
    );

  it("matches the server verdict once everything is answered", () => {
    for (const pick of ["first", "last"] as const) {
      const live = liveScore(every(pick));
      const final = manualReviewVerdict("brand", new Date(), every(pick));
      expect(live.overall).toBe(final.overall_score);
      expect(live.assessed).toBe(final.assessed_count);
      expect(live.band).toBe(final.band?.label ?? null);
      expect(live.topGap?.title).toBe(final.actions[0]?.title);
    }
  });

  it("scores nothing before a single-choice answer, even with tick-lists pre-filled", () => {
    const ticks = Object.fromEntries(SELF_CHECK.filter((q) => q.type === "multi").map((q) => [q.id, [] as string[]]));
    expect(liveScore(ticks)).toMatchObject({ assessed: 0, overall: null, topGap: null });
  });

  it("counts measured areas toward the threshold and never overwrites them", () => {
    const measured = { areas: { optimisation: 90, engagement: 40, consistency: 70, content_strategy: 60, conversion: 50 }, actions: [] };
    const live = liveScore(every("first"), measured);
    expect(live.areas.optimisation).toBe(90);
    expect(live.assessed).toBe(SCORED_DIMENSIONS.length);
    expect(liveScore({}, measured).overall).toBeNull();
  });
});