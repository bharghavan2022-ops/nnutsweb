/**
 * Project stories (brief §03 "Reusable project story").
 *
 * The eight stories below are imported from NNUTS' own published case studies on
 * nnutsmedia.com (Nov 2026), lightly edited for length. Figures are quoted exactly as
 * NNUTS published them. `needsReview: true` = NNUTS should re-confirm client approval
 * and figures before launch (brief: "secure rights, client approvals and verified outcomes").
 *
 * Media is still pending: add real hero/execution images or video for each project.
 */

export const WORK_CATEGORIES = [
  "Marketing Campaigns",
  "Video Production",
  "Branding & Identity",
  "Packaging & Design",
  "Digital Growth",
] as const;
export type WorkCategory = (typeof WORK_CATEGORIES)[number];

export type Tone = "ink" | "signal" | "clay" | "sage" | "sand" | "slate";

export type Media =
  | { kind: "placeholder"; label: string; tone: Tone; aspect?: string }
  | { kind: "image"; src: string; alt: string; width: number; height: number; aspect?: string }
  | { kind: "video"; src: string; poster: string; alt: string; aspect?: string };

export interface Project {
  slug: string;
  title: string;
  client: string;
  industry: string;
  location: string;
  categories: WorkCategory[];
  solution: "growth-marketing" | "creative-production" | "branding-design";
  scope: string[];
  summary: string;
  hero: Media;
  /** Card image on listings; falls back to `hero`. */
  cover?: Media;
  challenge: { lead: string; points: string[] };
  thinking: string[];
  actions: string[];
  execution: { media: Media; caption?: string }[];
  outcome: {
    /** true only when results are verified and approved for publication by the client. */
    verified: boolean;
    text: string;
    metrics: { value: string; label: string }[];
  };
  featured: boolean;
  placeholder: boolean;
  needsReview?: boolean;
  /** Old nnutsmedia.com path, redirected permanently to the new slug. */
  legacyPath?: string;
}

const ph = (label: string, tone: Tone, aspect?: string): Media => ({ kind: "placeholder", label, tone, aspect });

/* Media imported from nnutsmedia.com (Nov 2026) into /public/work/<slug>/. 720p is the best the old site served —
   swap in original masters when available. */
const img = (src: string, alt: string, width: number, height: number): Media => ({ kind: "image", src, alt, width, height, aspect: `${width}/${height}` });
const cover = (slug: string, client: string) => img(`/work/${slug}/cover.png`, `${client} — campaign creative by NNUTS Media`, 1226, 990);
const film = (slug: string, alt: string): Media => ({
  kind: "video",
  src: `/work/${slug}/film.mp4`,
  poster: `/work/${slug}/film-poster.jpg`,
  alt,
  aspect: "1226/990",
});

export const projects: Project[] = [
  {
    slug: "flythrills",
    title: "Flythrills",
    client: "Flythrills",
    industry: "Travel & Tourism",
    location: "Coimbatore",
    categories: ["Digital Growth", "Marketing Campaigns"],
    solution: "growth-marketing",
    scope: ["Social media marketing", "Performance marketing (Meta)", "Design & creative production", "Lead generation system"],
    summary: "From under 200 followers to 2K+ in 30 days — and a lead engine at around ₹25 a lead.",
    hero: cover("flythrills", "Flythrills"),
    challenge: {
      lead: "A travel brand with a strong vision and almost no online presence: fewer than 200 followers and barely any engagement.",
      points: [
        "Strong brand vision but weak online presence",
        "Less than 200 followers with minimal engagement",
        "No clear content direction or positioning",
        "Difficulty building trust and driving enquiries",
      ],
    },
    thinking: [
      "It started at a networking meet and an email about corporate travel. One look at the social presence showed the gap — and the opportunity.",
      "We went to the investor with a clean, no-fluff plan focused on outcomes, then aligned with the partner on execution backed by realistic projections.",
      "Month one built the foundation — mood boards and refined creatives — before growth and lead generation campaigns went live.",
    ],
    actions: [
      "Established a clear visual and content foundation",
      "Ran structured growth campaigns to build visibility",
      "Launched and optimised lead generation campaigns within a week",
      "Used campaign-led content — a Women’s Day campaign and a Goa giveaway — to drive traction and recall",
    ],
    execution: [
      { media: film("flythrills", "Flythrills social content showcase"), caption: "Social content for Flythrills" },
    ],
    outcome: {
      verified: false,
      text: "Low visibility became a structured growth system: consistent engagement and high-intent lead flow. The Women’s Day campaign also brought in a new client.",
      metrics: [
        { value: "200 → 2K+", label: "Followers in under 30 days" },
        { value: "~500", label: "Leads generated" },
        { value: "~₹25", label: "Cost per lead" },
      ],
    },
    featured: true,
    placeholder: false,
    needsReview: true,
    legacyPath: "/work/flythrills",
  },
  {
    slug: "arusuvai-arasu",
    title: "Arusuvai Arasu",
    client: "Arusuvai Arasu",
    industry: "Food & Catering",
    location: "South India",
    categories: ["Video Production", "Marketing Campaigns"],
    solution: "creative-production",
    scope: ["Video production", "Social media marketing", "Performance marketing (Meta)", "360° campaign execution"],
    summary: "Bringing a 75-year-old wedding catering legacy back into everyday recall.",
    hero: cover("arusuvai-arasu", "Arusuvai Arasu"),
    challenge: {
      lead: "A 75-year-old legacy brand, trusted across generations. Conversions were never the problem — awareness was.",
      points: [
        "Strong legacy and credibility, but low digital awareness",
        "Marketing hadn’t kept pace with changing audience behaviour",
        "A previous partnership had left a lack of trust and direction",
        "Content lacked consistency and storytelling depth",
        "Needed to reach newer audiences without losing a traditional identity",
      ],
    },
    thinking: [
      "The CEO came in with clarity and humility, looking to restart after a poor experience with a previous partner. The brief was just video production.",
      "It grew because the vision aligned: the expectation was to understand the brand like an internal team would.",
      "The focus became a consistent digital presence — bringing back their stories and shaping content around recall and personal branding, blending tradition with a structured content system.",
    ],
    actions: [
      "Built a consistent content system focused on storytelling and recall",
      "Introduced personal branding to strengthen emotional connection",
      "Produced high-quality video across weddings and events",
      "Delivered large-scale campaigns for Diwali Mela and Margazhi Sabhah",
    ],
    execution: [
      { media: film("arusuvai-arasu", "Arusuvai Arasu content showcase"), caption: "Content for Arusuvai Arasu" },
    ],
    outcome: {
      verified: false,
      text: "Awareness improved, organic reach scaled, and the brand began connecting with newer audiences — with steady organic lead flow alongside.",
      metrics: [
        { value: "300K+", label: "Views on individual videos" },
      ],
    },
    featured: true,
    placeholder: false,
    needsReview: true,
    legacyPath: "/work/tera-design",
  },
  {
    slug: "wraps-and-knots",
    title: "Wraps & Knots",
    client: "Wraps & Knots",
    industry: "Florist & Decor",
    location: "Chennai",
    categories: ["Digital Growth", "Marketing Campaigns"],
    solution: "growth-marketing",
    scope: ["Social media marketing", "Performance marketing (Meta)", "Design & creative production", "Google Business Profile optimisation"],
    summary: "A florist loved offline, finally seen online — starting with a first reel that crossed 60K organic views.",
    hero: cover("wraps-and-knots", "Wraps & Knots"),
    challenge: {
      lead: "Beautiful bouquets, thoughtful gifting and a warm store experience — none of which was showing up online.",
      points: [
        "Strong offline presence, minimal online visibility",
        "No consistent content direction or storytelling",
        "Low reach and engagement despite high-quality products",
        "Brand recall limited to existing, local customers",
        "Untapped potential in occasions, last-minute gifting and 24/7 availability",
      ],
    },
    thinking: [
      "It began with a reel collaboration after they spotted us at an event, and a visit to their College Road store.",
      "Build visibility first, step by step, with their expansion plans in mind. Bring the real in-store charm to screen — and lean on the 24/7 angle that makes them the go-to for last-minute surprises.",
    ],
    actions: [
      "Repositioned content around the real in-store experience and the emotion behind gifting",
      "Ran an organic-first strategy to revive reach and engagement",
      "Used hooks around occasions, urgency and relatability to build recall",
      "Added campaign moments — a Valentine’s push-up challenge and a topical AI-led cricket reel",
    ],
    execution: [
      { media: film("wraps-and-knots", "Wraps & Knots content showcase"), caption: "Content for Wraps & Knots" },
    ],
    outcome: {
      verified: false,
      text: "From hidden gem to widely noticed name — consistent organic performance, celebrity follows and new enquiries, as the brand grew from a smaller outlet to a larger presence at Boat Club.",
      metrics: [{ value: "60K+", label: "Organic views on the very first reel" }],
    },
    featured: true,
    placeholder: false,
    needsReview: true,
    legacyPath: "/work/wraps-%26-knots",
  },
  {
    slug: "homeflix",
    title: "Homeflix",
    client: "Homeflix",
    industry: "Audio & Entertainment",
    location: "South India",
    categories: ["Digital Growth"],
    solution: "growth-marketing",
    scope: ["Social media marketing", "Performance marketing (Meta)", "Design & creative production"],
    summary: "Repositioning a premium home-cinema brand online — and a lead system that closed a ₹15L+ deal.",
    hero: cover("homeflix", "Homeflix"),
    challenge: {
      lead: "An established premium home-cinema brand with big-name clients and ambitions to become a ₹100 crore brand — but an online presence that didn’t match.",
      points: [
        "Digital presence didn’t reflect premium positioning",
        "Content lacked structure despite a good follower base",
        "High-value offerings weren’t reaching the right audience",
        "No systemised lead flow across multiple locations",
      ],
    },
    thinking: [
      "We were introduced through our automation consultant, who had pinpointed the gap.",
      "Refine the content direction, build a consistent visual identity, and align the online presence with the real-world showroom experience — while lead generation ran across every location.",
    ],
    actions: [
      "Structured a content strategy aligned with premium brand perception",
      "Refined the visual identity to match the offline experience",
      "Launched location-based lead generation campaigns across all outlets",
      "Continuously optimised toward high-performing audience segments",
    ],
    execution: [
      {
        media: img("/work/homeflix/amplifiers-creative.png", "Homeflix product creative: “Amplifiers designed for headroom, not volume.”", 1080, 1350),
        caption: "Product marketing creative",
      },
    ],
    outcome: {
      verified: false,
      text: "Consistent enquiries, more walk-ins and early high-value conversions, with larger closures in the pipeline and the brand’s best cost per lead.",
      metrics: [{ value: "₹15L+", label: "Single deal closed from campaign leads" }],
    },
    featured: true,
    placeholder: false,
    needsReview: true,
    legacyPath: "/work/soru",
  },
  {
    slug: "green-tree-immigration",
    title: "Green Tree Immigration",
    client: "Green Tree Immigration",
    industry: "Immigration",
    location: "Pan India",
    categories: ["Marketing Campaigns", "Digital Growth"],
    solution: "growth-marketing",
    scope: ["Social media marketing", "Performance marketing (Meta)", "Lead generation system", "360° campaign execution", "OOH"],
    summary: "From social media management to full 360° marketing — including the '404' outdoor campaign across Chennai.",
    hero: img("/work/green-tree-immigration/ooh-campaign.png", "Green Tree Immigration outdoor branding campaign by NNUTS Media", 1536, 1024),
    cover: cover("green-tree-immigration", "Green Tree Immigration"),
    challenge: {
      lead: "A brand with a strong vision and structured business, but a gap in how that vision showed up in content and communication.",
      points: [
        "Content didn’t reflect the brand’s potential",
        "Early misalignment in expectations and output — the partnership nearly ended",
        "Limited differentiation in a crowded immigration market",
        "No integrated marketing across online and offline channels",
        "Needed stronger visibility and lead generation systems",
      ],
    },
    thinking: [
      "The first phase wasn’t smooth. But the belief in the brand’s vision held — and they chose to continue.",
      "Over the next three months the approach changed completely: social media management became a 360° effort across online and offline channels, including our first outdoor campaigns.",
    ],
    actions: [
      "Realigned strategy with the brand’s vision and long-term goals",
      "Moved from social media management to 360° marketing",
      "Executed OOH campaigns across Chennai, including the '404' concept",
      "Built structured content, messaging and lead generation systems",
    ],
    execution: [
      { media: film("green-tree-immigration", "Green Tree Immigration content showcase"), caption: "Content for Green Tree Immigration" },
    ],
    outcome: {
      verified: false,
      text: "The brand moved from inconsistency to strong visibility, structured lead flow and scalable growth — and the '404' campaign broke through a crowded category.",
      metrics: [],
    },
    featured: true,
    placeholder: false,
    needsReview: true,
    legacyPath: "/work/baseline",
  },
  {
    slug: "the-wilsons-bespoke",
    title: "The Wilson’s Bespoke",
    client: "The Wilson’s Bespoke",
    industry: "Luxury Fashion",
    location: "South India & Dubai",
    categories: ["Digital Growth", "Video Production"],
    solution: "growth-marketing",
    scope: ["Social media marketing", "Performance marketing (Meta)", "Design & creative production", "Lead generation system"],
    summary: "Turning consistent-but-flat bespoke tailoring content into story-led craft — at around ₹26 a lead.",
    hero: img("/work/the-wilsons-bespoke/campaign-wide.png", "The Wilson’s Bespoke social media campaign by NNUTS Media", 3780, 1890),
    cover: cover("the-wilsons-bespoke", "The Wilson’s Bespoke"),
    challenge: {
      lead: "Every piece is custom-made and most orders come in last minute. Posting was consistent; the storytelling wasn’t.",
      points: [
        "Last-minute bespoke orders made content planning hard",
        "Content was consistent but lacked depth",
        "Craftsmanship and detailing weren’t coming through",
        "Lower walk-in traction in Chennai and Dubai",
      ],
    },
    thinking: [
      "Build a narrative around each piece — slow down where needed and capture the details that reflect the work behind it.",
      "Support it with paid campaigns to drive walk-ins where traction was lower, and use AI-powered visuals for ideas conventional production couldn’t easily reach.",
    ],
    actions: [
      "Shifted to story-led content highlighting craftsmanship and detail",
      "Built a flexible content workflow around last-minute orders",
      "Ran paid campaigns for walk-ins in Chennai and Dubai",
      "Introduced AI-powered visuals to expand creative possibilities",
    ],
    execution: [
      { media: film("the-wilsons-bespoke", "The Wilson’s Bespoke content showcase"), caption: "Content for The Wilson’s Bespoke" },
    ],
    outcome: {
      verified: false,
      text: "Improved engagement, better lead quality and more walk-ins, with some of the best cost efficiencies in the category.",
      metrics: [
        { value: "~₹26", label: "Cost per lead" },
        { value: "~2%", label: "Conversion rate" },
      ],
    },
    featured: false,
    placeholder: false,
    needsReview: true,
    legacyPath: "/work/lumina-tech",
  },
  {
    slug: "thambulaaa",
    title: "Thambulaaa",
    client: "Thambulaaa Return Gifts",
    industry: "Customised Gifting",
    location: "Chennai",
    categories: ["Digital Growth"],
    solution: "growth-marketing",
    scope: ["Social media marketing", "Performance marketing (Meta)", "Design & creative production", "Lead generation system", "Google Business Profile optimisation"],
    summary: "Reviving a flagged account and simplifying a huge product range into content that drives enquiries.",
    hero: cover("thambulaaa", "Thambulaaa"),
    challenge: {
      lead: "Strong product depth and customisation — but so many options that choosing was hard, a previous partner who only posted, and an account that had been flagged.",
      points: [
        "Too many SKUs and customisation options for customers to decide",
        "Previous approach lacked strategy — nothing moved",
        "Account flagged, with reach and engagement down",
        "No system for turning interest into enquiries",
      ],
    },
    thinking: [
      "The brand had experience, story and product strength; it just wasn’t being translated online.",
      "Build a structured content approach and a clearer narrative, and bring the account back to life gradually — then add paid support to the momentum.",
    ],
    actions: [
      "Built a content structure that simplifies choice and guides decisions",
      "Moved from random posting to strategy-led storytelling",
      "Introduced paid ads to drive enquiries",
      "Found that static creatives outperformed reels — and scaled accordingly",
    ],
    execution: [
      { media: film("thambulaaa", "Thambulaaa content showcase"), caption: "Content for Thambulaaa" },
    ],
    outcome: {
      verified: false,
      text: "Engagement recovered and enquiries increased. CRM and SEO work is under way to strengthen conversion and organic lead flow.",
      metrics: [],
    },
    featured: false,
    placeholder: false,
    needsReview: true,
    legacyPath: "/work/raylux",
  },
  {
    slug: "job-booster-india",
    title: "Job Booster India",
    client: "Job Booster India",
    industry: "Recruitment & CSR",
    location: "South India",
    categories: ["Digital Growth", "Video Production"],
    solution: "growth-marketing",
    scope: ["Social media marketing", "Performance marketing (Meta)", "Design & creative production", "SEO", "Documentary video"],
    summary: "Our first client, three years on: adding a creative layer to HR, recruitment and CSR.",
    hero: cover("job-booster-india", "Job Booster India"),
    challenge: {
      lead: "A stable brand with regular posting in a serious category — HR, recruitment and CSR — where content isn’t engaging by default.",
      points: [
        "Engagement is naturally limited in a serious industry",
        "Content was consistent but not differentiated",
        "Making HR and CSR engaging without losing credibility",
        "Balancing brand building with occasional lead generation",
      ],
    },
    thinking: [
      "What began as a client relationship became a collaboration — monthly shoots, constant conversations, growing alongside each other.",
      "Add a creative layer to a structured industry, and expand scope as the brand grew.",
    ],
    actions: [
      "Built a consistent content system for organic audience growth",
      "Ran targeted campaigns for recruitment and CSR consultation across Google, LinkedIn and Meta",
      "Expanded into SEO for long-term discoverability",
      "Produced a documentary-style film capturing their CSR initiatives",
    ],
    execution: [
      {
        media: {
          kind: "video",
          src: "/work/job-booster-india/documentary.mp4",
          poster: "/work/job-booster-india/documentary-poster.jpg",
          alt: "Job Booster India video by NNUTS Media",
          aspect: "2/1",
        },
        caption: "Video production for Job Booster India",
      },
      { media: film("job-booster-india", "Job Booster India content showcase"), caption: "Social content for Job Booster India" },
    ],
    outcome: {
      verified: false,
      text: "A stable brand elevated through consistent creativity and steady expansion — from social media to SEO and large-scale content production.",
      metrics: [],
    },
    featured: false,
    placeholder: false,
    needsReview: true,
    legacyPath: "/work/capri-allee%C2%A0",
  },
];

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);
export const featuredProjects = () => projects.filter((p) => p.featured);

/** Visible projects: placeholders disappear when placeholders are switched off. */
export const visibleProjects = (showPlaceholders: boolean) =>
  projects.filter((p) => showPlaceholders || !p.placeholder);

export function relatedProjects(project: Project, limit = 2) {
  return projects
    .filter((p) => p.slug !== project.slug)
    .map((p) => ({ p, score: (p.solution === project.solution ? 2 : 0) + p.categories.filter((c) => project.categories.includes(c)).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}
