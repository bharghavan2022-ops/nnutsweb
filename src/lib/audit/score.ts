import type { PublicProfile } from "./provider";
import {
  CADENCE_BANDS,
  DIMENSIONS,
  ENGAGEMENT_BANDS,
  MEASURED_ACTIONS,
  MIN_ASSESSED_FOR_SCORE,
  MIN_POSTS,
  RECENT_WINDOW_DAYS,
  SCORED_DIMENSIONS,
  bandFor,
  type ActionTemplate,
  type DimensionKey,
  type Evidence,
} from "./rubric";
import { scoreSelfCheck, type Answers } from "./selfcheck";

export type DimensionResult =
  | { key: DimensionKey; label: string; status: "assessed"; score: number; signals: string[]; evidence: Evidence }
  | { key: DimensionKey; label: string; status: "not_assessed"; reason: string };

export interface Action extends ActionTemplate {
  dimension: DimensionKey;
  evidence: Evidence;
}

export interface AuditVerdict {
  handle: string;
  status: "assessed" | "limited" | "manual_review";
  assessed_count: number;
  scored_total: number;
  /** Only present when coverage meets the approved threshold. */
  overall_score: number | null;
  /** Descriptive band for the overall score. Null whenever there's no overall score. */
  band: { label: string; meaning: string } | null;
  /** How many areas came from public data versus the visitor's own answers. */
  basis: { measured: number; self_reported: number };
  dimensions: DimensionResult[];
  strengths: string[];
  opportunities: string[];
  /** What to do, ordered by impact then effort. */
  actions: Action[];
  /** Descriptive facts from the account's own recent posts. Not benchmarks. */
  insights: string[];
  next_steps: string[];
  disclaimer: string;
  generated_at: string;
}

interface Finding {
  dimension: DimensionKey;
  text: string;
  weight: number; // for ordering
}

const DISCLAIMER_MEASURED =
  "This quick verdict uses only public information Instagram makes available for professional accounts. " +
  "Reach, saves, audience and conversion data are private and are not assessed. " +
  "Visual identity, content quality and positioning need human review, which the detailed audit includes.";

const DISCLAIMER_MIXED =
  "Areas marked Measured come from public information Instagram makes available for professional accounts. " +
  "Areas marked Self-reported come from your own answers and haven't been checked. " +
  "Reach, saves, audience and sales data are private and are not assessed. The detailed audit verifies everything by hand.";

const DISCLAIMER_SELF =
  "Nothing here was read from Instagram. Every score comes from your own answers, so it's only as accurate as they are. " +
  "It's a structured checklist, not a measurement. The detailed audit looks at the real profile and posts by hand.";

const label = (key: DimensionKey) => DIMENSIONS.find((d) => d.key === key)!.label;
const notAssessed = (key: DimensionKey, reason: string): DimensionResult => ({ key, label: label(key), status: "not_assessed", reason });
const assessed = (key: DimensionKey, score: number, signals: string[], evidence: Evidence): DimensionResult => ({
  key, label: label(key), status: "assessed", score: clamp(score), signals, evidence,
});
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

const HUMAN_REVIEW = "Needs human review. Included in the detailed audit.";
const QUEUED = "Queued for manual review by the NNUTS team.";

const CTA = /\b(shop|book|order|dm|message us|whatsapp|enquire|enquiry|contact|call|visit|download|sign ?up|subscribe|register|buy|link in bio|tap)\b/i;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Collects raised actions and strengths while the verdict is built. */
class Collector {
  actions: Action[] = [];
  strengths: Finding[] = [];
  insights: string[] = [];
  raise(dimension: DimensionKey, evidence: Evidence, tpl: ActionTemplate) {
    this.actions.push({ ...tpl, dimension, evidence });
  }
}

export function scoreProfile(profile: PublicProfile, now = new Date(), answers: Answers = {}): AuditVerdict {
  const c = new Collector();
  const results = new Map<DimensionKey, DimensionResult>();

  // --- Profile Optimisation: completeness of public profile fields -------------
  {
    const signals: string[] = [];
    let score = 0;
    const bio = profile.biography?.trim() ?? "";
    if (profile.name?.trim()) { score += 20; signals.push("Display name set"); }
    else c.raise("optimisation", "measured", MEASURED_ACTIONS.name);
    if (profile.profile_picture_url) { score += 15; signals.push("Profile picture set"); }
    if (bio.length >= 40) { score += 35; signals.push("Descriptive bio"); }
    else if (bio.length > 0) { score += 15; signals.push("Short bio"); c.raise("optimisation", "measured", MEASURED_ACTIONS.bio_short); }
    else c.raise("optimisation", "measured", MEASURED_ACTIONS.bio_missing);
    if (profile.website) { score += 30; signals.push("Website link present"); }
    else c.raise("optimisation", "measured", MEASURED_ACTIONS.link_missing);
    if (score >= 85) c.strengths.push({ dimension: "optimisation", text: "Profile basics are complete: name, bio and link are all in place.", weight: 5 });
    results.set("optimisation", assessed("optimisation", score, signals, "measured"));
  }

  // --- Recent posts window -----------------------------------------------------
  const windowStart = now.getTime() - RECENT_WINDOW_DAYS * 86_400_000;
  const posts = profile.media.filter((m) => !Number.isNaN(Date.parse(m.timestamp)));
  const recent = posts.filter((m) => Date.parse(m.timestamp) >= windowStart);

  // --- Consistency: posting cadence over the span we can actually observe -------
  if (posts.length < MIN_POSTS && (profile.media_count ?? 0) >= MIN_POSTS) {
    results.set("consistency", notAssessed("consistency", "Recent posts weren't available to measure cadence."));
  } else if ((profile.media_count ?? posts.length) < MIN_POSTS) {
    results.set("consistency", notAssessed("consistency", `Fewer than ${MIN_POSTS} posts, too early to judge cadence.`));
    c.raise("consistency", "measured", { ...MEASURED_ACTIONS.cadence_low, title: "Build up a body of posts", why: "There isn't enough content yet for a visitor to judge the brand.", how: "Publish a first set of 9–12 posts that show what you offer, so the grid has something to say." });
  } else {
    // We fetch at most 24 posts. If they all fall inside the window, dividing by the full
    // window would understate a busy account, so measure over the span the posts cover.
    const oldest = Math.min(...posts.map((m) => Date.parse(m.timestamp)));
    const coveredDays = Math.max(14, (now.getTime() - oldest) / 86_400_000);
    const windowDays = Math.min(RECENT_WINDOW_DAYS, coveredDays);
    const perWeek = recent.length / (windowDays / 7);
    const score =
      perWeek >= CADENCE_BANDS.strong ? 95 : perWeek >= CADENCE_BANDS.moderate ? 70 : perWeek >= CADENCE_BANDS.weak ? 45 : recent.length > 0 ? 25 : 10;
    const signals = [`${recent.length} posts in the last ${Math.round(windowDays)} days (~${perWeek.toFixed(1)}/week)`];
    const lastDays = Math.floor((now.getTime() - Math.max(...posts.map((m) => Date.parse(m.timestamp)))) / 86_400_000);
    if (lastDays > 14) c.insights.push(`The last public post was ${lastDays} days ago.`);
    if (score >= 70) c.strengths.push({ dimension: "consistency", text: `Consistent publishing: about ${perWeek.toFixed(1)} posts a week recently.`, weight: score / 10 });
    else c.raise("consistency", "measured", recent.length === 0 ? MEASURED_ACTIONS.inactive : MEASURED_ACTIONS.cadence_low);
    results.set("consistency", assessed("consistency", score, signals, "measured"));
  }

  // --- Content Strategy: format mix and caption use (structure, not quality) ---
  const sample = recent.length >= MIN_POSTS ? recent : posts.slice(0, 12);
  const isReel = (m: (typeof sample)[number]) => m.media_product_type === "REELS" || m.media_type === "VIDEO";
  const formatOf = (m: (typeof sample)[number]) => (isReel(m) ? "Reels" : m.media_type === "CAROUSEL_ALBUM" ? "carousels" : "single images");
  if (sample.length < MIN_POSTS) {
    results.set("content_strategy", notAssessed("content_strategy", "Not enough recent public posts to assess."));
  } else {
    const formats = new Set(sample.map(formatOf));
    const videoShare = sample.filter(isReel).length / sample.length;
    const captioned = sample.filter((m) => (m.caption?.trim().length ?? 0) >= 40).length / sample.length;
    const score = clamp(formats.size * 20 + (videoShare >= 0.25 ? 20 : videoShare * 80) + captioned * 20);
    const signals = [
      `Formats used: ${[...formats].join(", ")}`,
      `${Math.round(videoShare * 100)}% video/Reels`,
      `${Math.round(captioned * 100)}% posts with substantive captions`,
    ];
    if (formats.size >= 3) c.strengths.push({ dimension: "content_strategy", text: "Good format mix: images, carousels and video are all in use.", weight: 6 });
    if (videoShare < 0.25) c.raise("content_strategy", "measured", MEASURED_ACTIONS.video_low);
    if (captioned < 0.5) c.raise("content_strategy", "measured", MEASURED_ACTIONS.captions_short);
    results.set("content_strategy", assessed("content_strategy", score, signals, "measured"));
  }

  // --- Engagement Signals: public likes + comments vs followers ----------------
  const followers = profile.followers_count ?? 0;
  const withLikes = sample.filter((m) => typeof m.like_count === "number");
  if (followers <= 0 || sample.length < MIN_POSTS) {
    results.set("engagement", notAssessed("engagement", "Follower count or recent posts not available."));
  } else if (withLikes.length < sample.length / 2) {
    results.set("engagement", notAssessed("engagement", "Like counts are hidden on most recent posts."));
  } else {
    const interactions = withLikes.map((m) => (m.like_count ?? 0) + (m.comments_count ?? 0));
    // Median, not mean: one viral post shouldn't flatter an otherwise quiet account.
    const typical = median(interactions);
    const rate = typical / followers;
    const score = rate >= ENGAGEMENT_BANDS.strong ? clamp(80 + (rate - ENGAGEMENT_BANDS.strong) * 500) : rate >= ENGAGEMENT_BANDS.moderate ? clamp(50 + ((rate - ENGAGEMENT_BANDS.moderate) / (ENGAGEMENT_BANDS.strong - ENGAGEMENT_BANDS.moderate)) * 30) : clamp((rate / ENGAGEMENT_BANDS.moderate) * 50);
    const signals = [`Typical post draws ≈ ${(rate * 100).toFixed(2)}% of followers (likes + comments, median of ${withLikes.length} posts)`];
    if (score >= 70) c.strengths.push({ dimension: "engagement", text: `Healthy public engagement: around ${(rate * 100).toFixed(1)}% of followers interact with a typical post.`, weight: score / 10 });
    else c.raise("engagement", "measured", MEASURED_ACTIONS.engagement_low);
    results.set("engagement", assessed("engagement", score, signals, "measured"));

    // Descriptive insights from the account's own posts. Not compared against any industry benchmark.
    const total = interactions.reduce((s, n) => s + n, 0);
    const top = Math.max(...interactions);
    if (withLikes.length >= 8 && total > 0 && top / total >= 0.4) {
      c.insights.push(`One post accounts for about ${Math.round((top / total) * 100)}% of recent interactions, so a typical post does less than the average suggests.`);
    }
    const groups = new Map<string, number[]>();
    for (const m of withLikes) {
      const g = formatOf(m);
      groups.set(g, [...(groups.get(g) ?? []), (m.like_count ?? 0) + (m.comments_count ?? 0)]);
    }
    const means = [...groups].filter(([, v]) => v.length >= 3).map(([k, v]) => ({ k, mean: v.reduce((s, n) => s + n, 0) / v.length }));
    if (means.length >= 2) {
      means.sort((a, b) => b.mean - a.mean);
      const [best, worst] = [means[0], means[means.length - 1]];
      if (worst.mean > 0 && best.mean / worst.mean >= 1.5) {
        c.insights.push(`On your own recent posts, ${best.k} average about ${(best.mean / worst.mean).toFixed(1)}× the interactions of ${worst.k}.`);
      }
    }
  }

  // --- Conversion Readiness: visible signals only (never actual leads or sales) --
  {
    const bio = profile.biography ?? "";
    const bioCta = CTA.test(bio);
    const hasLink = Boolean(profile.website);
    const signals: string[] = [hasLink ? "Link in bio present" : "No link in bio", bioCta ? "Bio asks for a next step" : "Bio has no call to action"];
    let score: number;
    if (sample.length >= MIN_POSTS) {
      const share = sample.filter((m) => CTA.test(m.caption ?? "")).length / sample.length;
      score = (hasLink ? 35 : 0) + (bioCta ? 35 : 0) + share * 30;
      signals.push(`${Math.round(share * 100)}% of recent captions ask for a next step`);
      if (share < 0.3) c.raise("conversion", "measured", MEASURED_ACTIONS.cta_captions);
    } else {
      score = (hasLink ? 50 : 0) + (bioCta ? 50 : 0);
    }
    if (!bioCta) c.raise("conversion", "measured", MEASURED_ACTIONS.cta_bio);
    if (score >= 85) c.strengths.push({ dimension: "conversion", text: "Visitors are given a clear way to act: a link, a call to action in the bio and in captions.", weight: 6 });
    signals.push("Visible signals only. Leads and sales aren't visible to us.");
    results.set("conversion", assessed("conversion", score, signals, "measured"));
  }

  return finalise(profile.username, results, c, answers, now);
}

/**
 * Fill every area that public data didn't assess from the visitor's own answers
 * (when they gave them), tagged "self_reported". Measured results are never overwritten.
 */
function fillSelfReported(results: Map<DimensionKey, DimensionResult>, c: Collector, answers: Answers, unscoredReason: string) {
  for (const d of SCORED_DIMENSIONS) {
    if (results.get(d.key)?.status === "assessed") continue;
    const self = scoreSelfCheck(d.key, answers);
    if (self) {
      results.set(d.key, assessed(d.key, self.score, self.signals, "self_reported"));
      for (const a of self.actions) c.raise(d.key, "self_reported", a);
      if (self.score >= 85) c.strengths.push({ dimension: d.key, text: `${d.label} looks like a strength, by your own account.`, weight: self.score / 10 - 1 });
    } else if (!results.has(d.key)) {
      results.set(d.key, notAssessed(d.key, unscoredReason));
    }
  }
}

const EFFORT_ORDER = { quick: 0, month: 1, ongoing: 2 } as const;

function rankActions(actions: Action[]): Action[] {
  const seen = new Set<string>();
  const perDimension = new Map<DimensionKey, number>();
  return actions
    .sort((a, b) => b.impact - a.impact || EFFORT_ORDER[a.effort] - EFFORT_ORDER[b.effort])
    .filter((a) => {
      if (seen.has(a.title)) return false;
      const n = perDimension.get(a.dimension) ?? 0;
      if (n >= 2) return false; // two actions per area keeps the list usable
      seen.add(a.title);
      perDimension.set(a.dimension, n + 1);
      return true;
    })
    .slice(0, 8);
}

function finalise(handle: string, results: Map<DimensionKey, DimensionResult>, c: Collector, answers: Answers, now: Date): AuditVerdict {
  fillSelfReported(results, c, answers, results.size === 0 ? QUEUED : HUMAN_REVIEW);
  results.set("growth", notAssessed("growth", "Built from the actions below and expanded in the detailed audit."));

  const dimensions = DIMENSIONS.map((d) => results.get(d.key)!);
  const scored = dimensions.filter((d) => d.key !== "growth" && d.status === "assessed") as Extract<DimensionResult, { status: "assessed" }>[];
  const canScore = scored.length >= MIN_ASSESSED_FOR_SCORE;
  const overall = canScore ? clamp(scored.reduce((s, d) => s + d.score, 0) / scored.length) : null;
  const basis = {
    measured: scored.filter((d) => d.evidence === "measured").length,
    self_reported: scored.filter((d) => d.evidence === "self_reported").length,
  };

  const actions = rankActions(c.actions);
  const opp = actions.slice(0, 3).map((a) => a.title);
  if (opp.length < 3) opp.push("Visual identity, content quality and positioning haven't been reviewed yet. The detailed audit covers them.");

  const byWeight = (a: Finding, b: Finding) => b.weight - a.weight;
  return {
    handle,
    status: scored.length === 0 ? "manual_review" : canScore ? "assessed" : "limited",
    assessed_count: scored.length,
    scored_total: SCORED_DIMENSIONS.length,
    overall_score: overall,
    band: overall === null ? null : { label: bandFor(overall).label, meaning: bandFor(overall).meaning },
    basis,
    dimensions,
    // Never pad strengths with invented praise: show only what the data supports.
    strengths: c.strengths.sort(byWeight).slice(0, 3).map((f) => f.text),
    opportunities: opp.slice(0, 3),
    actions,
    insights: c.insights.slice(0, 3),
    next_steps: [
      "Request the detailed 9X audit for a human review of all nine areas.",
      "Book a consultation to turn the actions into a content and growth plan.",
    ],
    disclaimer: basis.measured === 0 ? DISCLAIMER_SELF : basis.self_reported === 0 ? DISCLAIMER_MEASURED : DISCLAIMER_MIXED,
    generated_at: now.toISOString(),
  };
}

/**
 * Verdict when Instagram can't be read automatically (the brief's MVP fallback).
 * With no answers, nothing is scored or claimed. With answers, only the visitor's
 * own self-reported scorecard is produced, labelled as such.
 */
export function manualReviewVerdict(handle: string, now = new Date(), answers: Answers = {}): AuditVerdict {
  const verdict = finalise(handle, new Map(), new Collector(), answers, now);
  if (verdict.assessed_count > 0) return verdict;
  return {
    ...verdict,
    dimensions: DIMENSIONS.map((d) => notAssessed(d.key, QUEUED)),
    status: "manual_review",
    overall_score: null,
    band: null,
    actions: [],
    opportunities: [],
    strengths: [],
    insights: [],
    next_steps: [
      "Request the detailed audit and the NNUTS team will review your profile manually.",
      "Or book a consultation to talk through your Instagram goals directly.",
    ],
    disclaimer:
      "An instant automated assessment isn't available for this profile right now. " +
      "Nothing has been scored or estimated. A team member reviews the profile manually when you request the detailed audit.",
  };
}
