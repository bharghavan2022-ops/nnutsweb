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
  { key: "conversion", label: "Conversion Readiness", automatable: true },
  { key: "growth", label: "Growth Opportunities", automatable: false },
] as const;

export type DimensionKey = (typeof DIMENSIONS)[number]["key"];

/** Scored dimensions (Growth Opportunities is the output, not a score). */
export const SCORED_DIMENSIONS = DIMENSIONS.filter((d) => d.key !== "growth");

/**
 * Public data can assess 5 of 8 scored dimensions, so a measured-only verdict is always
 * *limited*. The visitor's self-check (labelled self-reported) can complete the rest.
 */
export const MIN_ASSESSED_FOR_SCORE = 6;

/** Need at least this many recent public posts to judge content/consistency/engagement. */
export const MIN_POSTS = 6;

/** Engagement rate bands = avg(likes + comments) / followers on recent posts. */
export const ENGAGEMENT_BANDS = { strong: 0.03, moderate: 0.01 };

/** Posts per week over the recent window. */
export const CADENCE_BANDS = { strong: 3, moderate: 1, weak: 0.5 };

export const RECENT_WINDOW_DAYS = 90;

/* ---------------------------------------------------------------------------
 * Evidence, actions and bands
 * ------------------------------------------------------------------------- */

/** Where a dimension's score comes from. Never blended: each area has exactly one source. */
export type Evidence = "measured" | "self_reported";

export type Effort = "quick" | "month" | "ongoing";

export interface ActionTemplate {
  title: string;
  /** One plain sentence: why this matters. */
  why: string;
  /** What to actually do. Specific enough to start today. */
  how: string;
  effort: Effort;
  /** 3 = moves the needle most. Draft ordering, to be approved with the rubric. */
  impact: 1 | 2 | 3;
}

export const EFFORT_LABEL: Record<Effort, string> = {
  quick: "Quick win · under a day",
  month: "This month",
  ongoing: "Ongoing habit",
};

/** Draft bands. Descriptive labels only; they make no claim about revenue or rankings. */
export const BANDS = [
  { min: 80, label: "Strong", meaning: "The basics are working. The gains now come from testing and sharpening, not fixing." },
  { min: 60, label: "Solid", meaning: "A sound base with a few clear gaps. Closing the top ones should be noticeable." },
  { min: 40, label: "Developing", meaning: "Some things are in place, but visitors will hit friction. Start with the actions below." },
  { min: 0, label: "Foundations to build", meaning: "The essentials aren't there yet. That's good news: the first fixes are quick and cheap." },
] as const;

export const bandFor = (score: number) => BANDS.find((b) => score >= b.min)!;

/** Which NNUTS service area is most relevant when an area scores low. A pointer, not a pitch. */
export const RELATED_SOLUTION: Record<DimensionKey, string> = {
  positioning: "branding-design",
  optimisation: "growth-marketing",
  visual_identity: "branding-design",
  content_quality: "creative-production",
  content_strategy: "growth-marketing",
  engagement: "growth-marketing",
  consistency: "growth-marketing",
  conversion: "growth-marketing",
  growth: "growth-marketing",
};

/** How each area is scored, shown to visitors under "How we score". */
export const SCORING_NOTES: Record<DimensionKey, string> = {
  positioning: "Self-reported: what your bio says and whether a stranger could tell what you do.",
  optimisation: "Measured from the public profile (name, photo, bio, link). Self-reported when we can't read it.",
  visual_identity: "Self-reported: whether the grid reads as one brand. Needs an eye to verify.",
  content_quality: "Self-reported: craft and hooks. The detailed audit reviews the actual posts.",
  content_strategy: "Measured: format mix and caption use over recent posts. Self-reported when we can't read it.",
  engagement: "Measured: public likes and comments against followers. Self-reported when we can't read it.",
  consistency: "Measured: posting rhythm over recent posts. Self-reported when we can't read it.",
  conversion: "Measured: visible calls to action. Self-reported for routes and tracking we can't see.",
  growth: "Not scored. It's the output: the actions below, ordered by impact and effort.",
};

/** Actions raised from measured public data. */
export const MEASURED_ACTIONS = {
  name: { title: "Add a searchable display name", why: "The name field is what Instagram search matches first.", how: "Use your brand name plus the thing people would search for, e.g. “Brand | Handmade ceramics, Chennai”.", effort: "quick", impact: 2 },
  bio_missing: { title: "Write the bio", why: "It's the first thing a new visitor reads, and right now it's empty.", how: "Three lines: what you offer and for whom, where, and one next step. “Handmade ceramics for modern kitchens. Chennai. Order on WhatsApp ↓”.", effort: "quick", impact: 3 },
  bio_short: { title: "Make the bio say more", why: "A short bio leaves visitors guessing what you offer and what to do next.", how: "Cover four things: what you offer, who it's for, where you are, and one next step.", effort: "quick", impact: 3 },
  link_missing: { title: "Add a link visitors can act on", why: "Interested visitors have nowhere to go, so the interest evaporates.", how: "Point it at one page built for one action: WhatsApp chat, booking form or shop. Not the homepage.", effort: "quick", impact: 3 },
  inactive: { title: "Restart with a simple weekly rhythm", why: "An account with nothing recent looks closed to new visitors.", how: "Pick one day, post one thing every week for a month. Repurpose what you already have before making anything new.", effort: "month", impact: 3 },
  cadence_low: { title: "Set a posting rhythm you can keep", why: "Irregular posting makes it hard for the brand to stay visible or build a habit in followers.", how: "Choose a number you can sustain for three months (even twice a week) and plan the next four weeks in one sitting.", effort: "ongoing", impact: 2 },
  video_low: { title: "Add short-form video", why: "Reels are the main way Instagram shows content to people who don't follow you yet.", how: "Start with one Reel a week: a 15-second behind-the-scenes, a product in use, or one answer to a customer question.", effort: "ongoing", impact: 3 },
  captions_short: { title: "Use captions that carry the post", why: "Short captions waste the one place you can add context and a next step.", how: "Open with the hook, add one useful detail, close with one call to action.", effort: "quick", impact: 1 },
  engagement_low: { title: "Build in reasons to respond", why: "Posts that ask for nothing get nothing back, and replies are what keep a post moving.", how: "End posts with a real question or a choice. Reply to every comment in the first hour.", effort: "ongoing", impact: 2 },
  cta_bio: { title: "Put one clear next step in the bio", why: "Visitors who don't know what to do next, don't do anything.", how: "End the bio with one verb: “Order on WhatsApp ↓”, “Book a slot ↓”.", effort: "quick", impact: 3 },
  cta_captions: { title: "Ask for the next step in captions", why: "Few recent captions tell people what to do after reading.", how: "Close every product or offer post with one instruction: DM, tap the link, book now.", effort: "quick", impact: 2 },
} as const satisfies Record<string, ActionTemplate>;

/* ---------------------------------------------------------------------------
 * Self-check: what only the account owner can tell us
 * Used for areas public data can't show, and for every area when Instagram
 * isn't readable. Always labelled "self-reported". Never blended with measured.
 * ------------------------------------------------------------------------- */

export interface SelfCheckOption {
  id: string;
  label: string;
  /** single: score 0–100 for choosing this option. */
  score?: number;
  /** multi: raised when this item is NOT ticked. */
  missing?: ActionTemplate;
}

export interface SelfCheckQuestion {
  id: string;
  dimension: Exclude<DimensionKey, "growth">;
  prompt: string;
  hint?: string;
  type: "single" | "multi";
  options: SelfCheckOption[];
  /** single: raised when the chosen option scores below GAP_BELOW. */
  gap?: ActionTemplate;
}

export const GAP_BELOW = 70;

export const SELF_CHECK: SelfCheckQuestion[] = [
  {
    id: "pos_bio", dimension: "positioning", type: "multi",
    prompt: "What does your bio say? Tick everything that's true.",
    options: [
      { id: "offer", label: "What you offer", missing: { title: "Say what you offer in the bio", why: "If the bio doesn't name the product or service, nobody can tell whether you're relevant to them.", how: "Lead with the offer in plain words (“Wedding photography”), not a slogan.", effort: "quick", impact: 3 } },
      { id: "audience", label: "Who it's for", missing: { title: "Name who the bio is for", why: "People self-select fast. “For first-time homeowners” beats a general promise.", how: "Add the customer to the offer line: “Interiors for small Chennai apartments”.", effort: "quick", impact: 2 } },
      { id: "place", label: "Where you work or ship", missing: { title: "Add where you operate", why: "Local intent is strong, and out-of-area visitors need to know quickly if you serve them.", how: "Add the city or “Ships across India” to the bio.", effort: "quick", impact: 1 } },
      { id: "next", label: "A clear next step", missing: { title: "End the bio with a next step", why: "A bio without an instruction leaves the visitor to figure it out, and most won't.", how: "Finish with one verb and an arrow: “Book a slot ↓”.", effort: "quick", impact: 3 } },
    ],
  },
  {
    id: "pos_stranger", dimension: "positioning", type: "single",
    prompt: "Show your profile to someone who doesn't know you for five seconds. Could they say what you do?",
    options: [
      { id: "yes", label: "Yes, straight away", score: 100 },
      { id: "roughly", label: "Roughly", score: 60 },
      { id: "no", label: "Probably not", score: 20 },
    ],
    gap: { title: "Run the five-second test", why: "If a stranger can't say what you do in five seconds, your target customer won't either.", how: "Show the profile to three people outside your team for five seconds, then ask what you sell and for whom. Rewrite the bio and name field around what they got wrong.", effort: "quick", impact: 3 },
  },
  {
    id: "opt_basics", dimension: "optimisation", type: "multi",
    prompt: "Which of these are in place?",
    options: [
      { id: "photo", label: "Profile photo is your logo or a clear face", missing: { title: "Use a clear profile photo", why: "It's the smallest image on the platform and the one seen most often.", how: "Use the logo on a solid background, or a close-up face. Check it at thumbnail size.", effort: "quick", impact: 1 } },
      { id: "keyword", label: "Name field includes a keyword people search", missing: MEASURED_ACTIONS.name },
      { id: "highlights", label: "Highlights are organised, with cover designs", missing: { title: "Organise Highlights", why: "Highlights are the shop window of the profile: they answer the questions visitors have before following.", how: "Make 4–5: what you offer, prices or process, reviews, FAQs, contact. Give them matching covers.", effort: "month", impact: 2 } },
      { id: "link", label: "There's a link in the bio", missing: MEASURED_ACTIONS.link_missing },
    ],
  },
  {
    id: "opt_link", dimension: "optimisation", type: "single",
    prompt: "Where does your link in bio go?",
    options: [
      { id: "action", label: "A page built for one action (booking, WhatsApp, shop)", score: 100 },
      { id: "home", label: "Our homepage", score: 60 },
      { id: "list", label: "A list of links", score: 55 },
      { id: "none", label: "Nowhere yet", score: 0 },
    ],
    gap: { title: "Send the bio link to a page built for one action", why: "A homepage asks visitors to work out what to do. Every extra choice loses people.", how: "Make or pick one page with one action (WhatsApp chat, booking, shop) and link only that. Track the clicks.", effort: "quick", impact: 3 },
  },
  {
    id: "vis_consistency", dimension: "visual_identity", type: "single",
    prompt: "Do your posts look like they come from one brand?",
    options: [
      { id: "instant", label: "Instantly: shared colours, type and templates", score: 100 },
      { id: "mostly", label: "Mostly, with some drift", score: 65 },
      { id: "no", label: "Each post looks different", score: 20 },
    ],
    gap: { title: "Lock a simple visual system", why: "A grid that looks like one brand is remembered. One that looks different every time is scrolled past.", how: "Fix two colours, one or two typefaces and three post templates. Use them for everything for a month.", effort: "month", impact: 2 },
  },
  {
    id: "vis_covers", dimension: "visual_identity", type: "single",
    prompt: "Do Reel covers and Highlights match the grid?",
    options: [
      { id: "yes", label: "Yes, they're designed to match", score: 100 },
      { id: "partly", label: "Partly", score: 55 },
      { id: "no", label: "No, they're auto-picked", score: 15 },
    ],
    gap: { title: "Design the covers", why: "Covers are what the profile grid and Highlights row actually show. Auto-picked frames look random.", how: "Make one Reel cover template and one Highlight cover set in your brand colours.", effort: "quick", impact: 1 },
  },
  {
    id: "cq_craft", dimension: "content_quality", type: "single",
    prompt: "How would you rate the craft of most posts: light, sound, framing, editing?",
    options: [
      { id: "pro", label: "Produced to a professional standard", score: 100 },
      { id: "decent", label: "Decent, but some look rough", score: 60 },
      { id: "raw", label: "Mostly unedited phone clips", score: 25 },
    ],
    gap: { title: "Raise the floor on production", why: "Rough audio and poor light are the first things people judge, before they read a word.", how: "Fix the basics first: natural light, steady frame, clean audio. Then batch-shoot a month of content in one day.", effort: "month", impact: 2 },
  },
  {
    id: "cq_hook", dimension: "content_quality", type: "single",
    prompt: "Does the first line of a caption, or the first two seconds of a Reel, give a reason to stay?",
    options: [
      { id: "always", label: "Almost always", score: 100 },
      { id: "sometimes", label: "Sometimes", score: 55 },
      { id: "rarely", label: "Rarely", score: 20 },
    ],
    gap: { title: "Write the hook first", why: "Most people decide in the first moment whether to keep watching or reading.", how: "Write the opening line before anything else: a question, a surprising fact or the result. Cut anything before it.", effort: "ongoing", impact: 2 },
  },
  {
    id: "cs_pillars", dimension: "content_strategy", type: "single",
    prompt: "Do you plan content around a few repeating themes?",
    options: [
      { id: "written", label: "Yes, they're written down", score: 100 },
      { id: "informal", label: "Informally", score: 60 },
      { id: "no", label: "We post whatever comes up", score: 20 },
    ],
    gap: { title: "Pick three or four content themes", why: "Repeating themes let followers know what they'll get, and make planning far quicker.", how: "Choose themes like: product in use, behind the scenes, customer questions, proof. Give each a weekly slot.", effort: "month", impact: 2 },
  },
  {
    id: "cs_formats", dimension: "content_strategy", type: "multi",
    prompt: "Which formats did you publish in the last month?",
    options: [
      { id: "reels", label: "Reels", missing: MEASURED_ACTIONS.video_low },
      { id: "carousels", label: "Carousels", missing: { title: "Try carousels", why: "Carousels hold attention for several swipes, and suit explainers, tips and before/afters.", how: "Turn your next FAQ or how-to into a 5–7 slide carousel.", effort: "month", impact: 1 } },
      { id: "images", label: "Single images" },
      { id: "stories", label: "Stories" },
    ],
  },
  {
    id: "eng_reply", dimension: "engagement", type: "single",
    prompt: "How quickly do you reply to comments and DMs?",
    options: [
      { id: "day", label: "Within a day", score: 100 },
      { id: "days", label: "Within a few days", score: 55 },
      { id: "rarely", label: "Rarely", score: 15 },
    ],
    gap: { title: "Reply within a day", why: "A slow reply to an interested follower is a lost enquiry, and an unanswered comment tells others not to bother.", how: "Set a daily 15-minute reply slot. Add saved replies for the questions you get most.", effort: "ongoing", impact: 3 },
  },
  {
    id: "eng_prompt", dimension: "engagement", type: "single",
    prompt: "Do posts give people a reason to respond: a question, a choice, an offer?",
    options: [
      { id: "most", label: "Most do", score: 100 },
      { id: "some", label: "Some do", score: 55 },
      { id: "rarely", label: "Rarely", score: 20 },
    ],
    gap: MEASURED_ACTIONS.engagement_low,
  },
  {
    id: "con_freq", dimension: "consistency", type: "single",
    prompt: "How often did you post in the last month?",
    options: [
      { id: "3plus", label: "Three or more times a week", score: 100 },
      { id: "1to2", label: "One or two times a week", score: 70 },
      { id: "few", label: "A few times a month", score: 40 },
      { id: "barely", label: "Barely, or in bursts", score: 10 },
    ],
    gap: MEASURED_ACTIONS.cadence_low,
  },
  {
    id: "conv_cta", dimension: "conversion", type: "single",
    prompt: "Does your bio give one clear next step?",
    options: [
      { id: "one", label: "Yes, one clear step", score: 100 },
      { id: "many", label: "A few competing ones", score: 50 },
      { id: "none", label: "None", score: 0 },
    ],
    gap: MEASURED_ACTIONS.cta_bio,
  },
  {
    id: "conv_track", dimension: "conversion", type: "single",
    prompt: "Can you tell which enquiries or sales came from Instagram?",
    options: [
      { id: "tracked", label: "Yes, we track it", score: 100 },
      { id: "roughly", label: "Roughly, from asking people", score: 55 },
      { id: "no", label: "No", score: 15 },
    ],
    gap: { title: "Start tracking where enquiries come from", why: "Without it you can't tell whether Instagram is earning its time, so every decision is a guess.", how: "Use a tagged link in the bio, ask “how did you find us?” on every enquiry, and log the answers weekly.", effort: "quick", impact: 3 },
  },
];

export const questionsFor = (dimension: DimensionKey) => SELF_CHECK.filter((q) => q.dimension === dimension);
