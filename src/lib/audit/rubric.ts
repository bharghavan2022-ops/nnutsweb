/**
 * 9X Audit rubric.
 *
 * ⚠ DRAFT — the brief requires NNUTS to approve the rubric, thresholds and fallback
 * after a technical feasibility review. Every number in this file is a proposal.
 *
 * Honesty rules (brief §04):
 *  - Only public signals returned by Meta's Business Discovery API are used.
 *  - Anything we can't measure is reported as "not_assessed", never guessed.
 *  - Private metrics (reach, saves, conversions, demographics) are never inferred.
 *  - An overall score is published only when coverage meets MIN_ASSESSED_FOR_SCORE.
 */

export const DIMENSIONS = [
  { key: "positioning", label: "Profile Positioning", automatable: false },
  { key: "optimisation", label: "Profile Optimisation", automatable: true },
  { key: "visual_identity", label: "Visual Identity", automatable: false },
  { key: "content_quality", label: "Content Quality", automatable: false },
  { key: "content_strategy", label: "Content Strategy", automatable: true },
  { key: "engagement", label: "Engagement Signals", automatable: true },
  { key: "consistency", label: "Consistency", automatable: true },
  { key: "conversion", label: "Conversion Readiness", automatable: false },
  { key: "growth", label: "Growth Opportunities", automatable: false },
] as const;

export type DimensionKey = (typeof DIMENSIONS)[number]["key"];

/** Scored dimensions (Growth Opportunities is the output, not a score). */
export const SCORED_DIMENSIONS = DIMENSIONS.filter((d) => d.key !== "growth");

/**
 * With today's automated signals at most 4 of 8 scored dimensions can be assessed,
 * so the automated audit always returns a *limited* verdict. That is intentional.
 */
export const MIN_ASSESSED_FOR_SCORE = 6;

/** Need at least this many recent public posts to judge content/consistency/engagement. */
export const MIN_POSTS = 6;

/** Engagement rate bands = avg(likes + comments) / followers on recent posts. */
export const ENGAGEMENT_BANDS = { strong: 0.03, moderate: 0.01 };

/** Posts per week over the recent window. */
export const CADENCE_BANDS = { strong: 3, moderate: 1, weak: 0.5 };

export const RECENT_WINDOW_DAYS = 90;
