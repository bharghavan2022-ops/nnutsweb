import type { PublicProfile } from "./provider";
import {
  CADENCE_BANDS,
  DIMENSIONS,
  ENGAGEMENT_BANDS,
  MIN_ASSESSED_FOR_SCORE,
  MIN_POSTS,
  RECENT_WINDOW_DAYS,
  SCORED_DIMENSIONS,
  type DimensionKey,
} from "./rubric";

export type DimensionResult =
  | { key: DimensionKey; label: string; status: "assessed"; score: number; signals: string[] }
  | { key: DimensionKey; label: string; status: "not_assessed"; reason: string };

export interface Finding {
  dimension: DimensionKey;
  text: string;
  weight: number; // for ordering
}

export interface AuditVerdict {
  handle: string;
  status: "assessed" | "limited" | "manual_review";
  assessed_count: number;
  scored_total: number;
  /** Only present when coverage meets the approved threshold. */
  overall_score: number | null;
  dimensions: DimensionResult[];
  strengths: string[];
  opportunities: string[];
  next_steps: string[];
  disclaimer: string;
  generated_at: string;
}

const DISCLAIMER =
  "This quick verdict uses only public information Instagram makes available for professional accounts. " +
  "Reach, saves, audience and conversion data are private and are not assessed. " +
  "Visual identity, content quality and positioning need human review, which the detailed audit includes.";

const label = (key: DimensionKey) => DIMENSIONS.find((d) => d.key === key)!.label;
const notAssessed = (key: DimensionKey, reason: string): DimensionResult => ({
  key,
  label: label(key),
  status: "not_assessed",
  reason,
});
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

const HUMAN_REVIEW = "Needs human review — included in the detailed audit.";

export function scoreProfile(profile: PublicProfile, now = new Date()): AuditVerdict {
  const strengths: Finding[] = [];
  const opportunities: Finding[] = [];
  const results = new Map<DimensionKey, DimensionResult>();

  // --- Profile Optimisation: completeness of public profile fields -------------
  {
    const signals: string[] = [];
    let score = 0;
    const bio = profile.biography?.trim() ?? "";
    if (profile.name?.trim()) { score += 20; signals.push("Display name set"); }
    else opportunities.push({ dimension: "optimisation", text: "Add a clear display name — it's searchable on Instagram.", weight: 3 });
    if (profile.profile_picture_url) { score += 15; signals.push("Profile picture set"); }
    if (bio.length >= 40) { score += 35; signals.push("Descriptive bio"); }
    else if (bio.length > 0) { score += 15; signals.push("Short bio"); opportunities.push({ dimension: "optimisation", text: "Expand the bio to say what you offer, for whom, and what to do next.", weight: 6 }); }
    else opportunities.push({ dimension: "optimisation", text: "Write a bio: what you offer, for whom, and a clear next step.", weight: 9 });
    if (profile.website) { score += 30; signals.push("Website link present"); }
    else opportunities.push({ dimension: "optimisation", text: "Add a website or link-in-bio so interested visitors have somewhere to go.", weight: 8 });
    if (score >= 85) strengths.push({ dimension: "optimisation", text: "Profile basics are complete: name, bio and link are all in place.", weight: 5 });
    results.set("optimisation", { key: "optimisation", label: label("optimisation"), status: "assessed", score: clamp(score), signals });
  }

  // --- Recent posts window -----------------------------------------------------
  const windowStart = now.getTime() - RECENT_WINDOW_DAYS * 86_400_000;
  const posts = profile.media.filter((m) => !Number.isNaN(Date.parse(m.timestamp)));
  const recent = posts.filter((m) => Date.parse(m.timestamp) >= windowStart);

  // --- Consistency: posting cadence over the recent window ---------------------
  if (posts.length < MIN_POSTS && (profile.media_count ?? 0) >= MIN_POSTS) {
    results.set("consistency", notAssessed("consistency", "Recent posts weren't available to measure cadence."));
  } else if ((profile.media_count ?? posts.length) < MIN_POSTS) {
    results.set("consistency", notAssessed("consistency", `Fewer than ${MIN_POSTS} posts — too early to judge cadence.`));
    opportunities.push({ dimension: "consistency", text: "Build a posting rhythm — there isn't enough content yet for people to judge the brand.", weight: 8 });
  } else {
    // If all 24 fetched posts fall inside the window, the true cadence is at least this.
    const perWeek = recent.length / (RECENT_WINDOW_DAYS / 7);
    const score =
      perWeek >= CADENCE_BANDS.strong ? 95 : perWeek >= CADENCE_BANDS.moderate ? 70 : perWeek >= CADENCE_BANDS.weak ? 45 : recent.length > 0 ? 25 : 10;
    const signals = [`${recent.length} posts in the last ${RECENT_WINDOW_DAYS} days (~${perWeek.toFixed(1)}/week)`];
    if (score >= 70) strengths.push({ dimension: "consistency", text: `Consistent publishing — about ${perWeek.toFixed(1)} posts a week recently.`, weight: score / 10 });
    else opportunities.push({ dimension: "consistency", text: recent.length === 0 ? `No posts in the last ${RECENT_WINDOW_DAYS} days — the account looks inactive to new visitors.` : `Posting is irregular (~${perWeek.toFixed(1)}/week). A steady cadence keeps the brand visible.`, weight: 10 - score / 10 });
    results.set("consistency", { key: "consistency", label: label("consistency"), status: "assessed", score, signals });
  }

  // --- Content Strategy: format mix and caption use (structure, not quality) ---
  const sample = recent.length >= MIN_POSTS ? recent : posts.slice(0, 12);
  if (sample.length < MIN_POSTS) {
    results.set("content_strategy", notAssessed("content_strategy", "Not enough recent public posts to assess."));
  } else {
    const isReel = (m: (typeof sample)[number]) => m.media_product_type === "REELS" || m.media_type === "VIDEO";
    const formats = new Set(sample.map((m) => (isReel(m) ? "video" : m.media_type === "CAROUSEL_ALBUM" ? "carousel" : "image")));
    const videoShare = sample.filter(isReel).length / sample.length;
    const captioned = sample.filter((m) => (m.caption?.trim().length ?? 0) >= 40).length / sample.length;
    const score = clamp(formats.size * 20 + (videoShare >= 0.25 ? 20 : videoShare * 80) + captioned * 20);
    const signals = [
      `Formats used: ${[...formats].join(", ")}`,
      `${Math.round(videoShare * 100)}% video/Reels`,
      `${Math.round(captioned * 100)}% posts with substantive captions`,
    ];
    if (formats.size >= 3) strengths.push({ dimension: "content_strategy", text: "Good format mix — images, carousels and video are all in use.", weight: 6 });
    if (videoShare < 0.25) opportunities.push({ dimension: "content_strategy", text: "Little short-form video recently. Reels are the main discovery surface for new audiences.", weight: 7 });
    if (captioned < 0.5) opportunities.push({ dimension: "content_strategy", text: "Many captions are very short. Captions that add context or a call to action work harder.", weight: 5 });
    results.set("content_strategy", { key: "content_strategy", label: label("content_strategy"), status: "assessed", score, signals });
  }

  // --- Engagement Signals: public likes + comments vs followers ----------------
  const followers = profile.followers_count ?? 0;
  const withLikes = sample.filter((m) => typeof m.like_count === "number");
  if (followers <= 0 || sample.length < MIN_POSTS) {
    results.set("engagement", notAssessed("engagement", "Follower count or recent posts not available."));
  } else if (withLikes.length < sample.length / 2) {
    results.set("engagement", notAssessed("engagement", "Like counts are hidden on most recent posts."));
  } else {
    const avg = withLikes.reduce((s, m) => s + (m.like_count ?? 0) + (m.comments_count ?? 0), 0) / withLikes.length;
    const rate = avg / followers;
    const score = rate >= ENGAGEMENT_BANDS.strong ? clamp(80 + (rate - ENGAGEMENT_BANDS.strong) * 500) : rate >= ENGAGEMENT_BANDS.moderate ? clamp(50 + ((rate - ENGAGEMENT_BANDS.moderate) / (ENGAGEMENT_BANDS.strong - ENGAGEMENT_BANDS.moderate)) * 30) : clamp((rate / ENGAGEMENT_BANDS.moderate) * 50);
    const signals = [`Public engagement ≈ ${(rate * 100).toFixed(2)}% of followers per post (likes + comments, ${withLikes.length} posts)`];
    if (score >= 70) strengths.push({ dimension: "engagement", text: `Healthy public engagement — around ${(rate * 100).toFixed(1)}% of followers interact with a typical post.`, weight: score / 10 });
    else opportunities.push({ dimension: "engagement", text: `Public engagement is around ${(rate * 100).toFixed(1)}% per post. Stronger hooks and community replies can lift it.`, weight: 10 - score / 10 });
    results.set("engagement", { key: "engagement", label: label("engagement"), status: "assessed", score, signals });
  }

  // --- Human-review dimensions ---------------------------------------------------
  for (const key of ["positioning", "visual_identity", "content_quality", "conversion"] as const) {
    results.set(key, notAssessed(key, HUMAN_REVIEW));
  }
  results.set("growth", notAssessed("growth", "Built from the findings below and expanded in the detailed audit."));

  return finalise(profile.username, results, strengths, opportunities, now);
}

function finalise(
  handle: string,
  results: Map<DimensionKey, DimensionResult>,
  strengths: Finding[],
  opportunities: Finding[],
  now: Date,
): AuditVerdict {
  const dimensions = DIMENSIONS.map((d) => results.get(d.key)!);
  const scored = dimensions.filter((d) => d.key !== "growth" && d.status === "assessed") as Extract<DimensionResult, { status: "assessed" }>[];
  const canScore = scored.length >= MIN_ASSESSED_FOR_SCORE;

  const byWeight = (a: Finding, b: Finding) => b.weight - a.weight;
  const opp = opportunities.sort(byWeight).map((f) => f.text);
  if (opp.length < 3) opp.push("Visual identity, content quality and positioning haven't been reviewed yet — the detailed audit covers them.");

  return {
    handle,
    status: canScore ? "assessed" : "limited",
    assessed_count: scored.length,
    scored_total: SCORED_DIMENSIONS.length,
    overall_score: canScore ? clamp(scored.reduce((s, d) => s + d.score, 0) / scored.length) : null,
    dimensions,
    // Never pad strengths with invented praise — show only what the data supports.
    strengths: strengths.sort(byWeight).slice(0, 3).map((f) => f.text),
    opportunities: opp.slice(0, 3),
    next_steps: [
      "Request the detailed 9X audit for a human review of all nine areas.",
      "Book a consultation to turn the findings into a content and growth plan.",
    ],
    disclaimer: DISCLAIMER,
    generated_at: now.toISOString(),
  };
}

/** Verdict when automated access isn't available (MVP fallback from the brief). */
export function manualReviewVerdict(handle: string, now = new Date()): AuditVerdict {
  return {
    handle,
    status: "manual_review",
    assessed_count: 0,
    scored_total: SCORED_DIMENSIONS.length,
    overall_score: null,
    dimensions: DIMENSIONS.map((d) => notAssessed(d.key, "Queued for manual review by the NNUTS team.")),
    strengths: [],
    opportunities: [],
    next_steps: [
      "Request the detailed audit and the NNUTS team will review your profile manually.",
      "Or book a consultation to talk through your Instagram goals directly.",
    ],
    disclaimer:
      "An instant automated assessment isn't available for this profile right now. " +
      "Nothing has been scored or estimated. A team member reviews the profile manually when you request the detailed audit.",
    generated_at: now.toISOString(),
  };
}
