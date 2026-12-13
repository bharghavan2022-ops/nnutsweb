import type { EnquiryRoute } from "@/lib/leads/schema";
import type { WorkCategory } from "./projects";

/**
 * The three core solutions (brief: "Three core solutions").
 * Copy is DRAFT — describes capabilities named in the brief, makes no outcome claims.
 */

export interface Solution {
  slug: string;
  index: string;
  title: string;
  /** Page <title> before the site suffix (keep the total under ~60 characters). */
  seoTitle: string;
  /** Meta description, 120–160 characters. */
  metaDescription: string;
  short: string;
  scope: string[];
  headline: string;
  intro: string;
  problems: string[];
  forWho: string;
  approach: { title: string; body: string }[];
  deliverables: string[];
  outcomes: string[];
  workCategories: WorkCategory[];
  enquiry: { route: Exclude<EnquiryRoute, "audit">; label: string; service?: string };
}

export const solutions: Solution[] = [
  {
    slug: "growth-marketing",
    index: "01",
    title: "Growth & Marketing",
    seoTitle: "Growth Marketing Services in Chennai",
    metaDescription:
      "Growth marketing in Chennai: strategy, social media management, campaigns and performance consultation, run month after month with monthly reporting.",
    short: "Strategy, social, campaigns and performance consultation.",
    scope: ["Strategy", "Social media", "Campaigns", "Performance consultation"],
    headline: "Attention is easy to buy. Enquiries aren’t.",
    intro:
      "We work out what to say, where to say it and how we’ll know it worked. Then we run it with you, month after month — and change course when the numbers tell us to.",
    problems: [
      "You post every day, and the enquiries still aren’t coming in.",
      "A launch is coming up and there’s no plan to make it land.",
      "Ad money goes out every month. Nobody can say what comes back.",
      "Your feed doesn’t look like the business you actually run.",
    ],
    forWho:
      "Founders and marketing teams who want a growth partner, not a posting service — especially if there’s no full content team in-house.",
    approach: [
      { title: "Diagnose", body: "Look hard at your channels, content and funnel. Agree what growth means in numbers before we make a single post." },
      { title: "Plan", body: "A channel and content plan with clear priorities, a calendar, and the numbers we’ll be judged on." },
      { title: "Run", body: "Content, publishing, community and campaigns, handled every month on retainer." },
      { title: "Measure & adjust", body: "Monthly reports on the numbers we agreed — and what we’re changing because of them." },
    ],
    deliverables: [
      "Growth and channel strategy",
      "Social media management",
      "Social and ad creatives",
      "Campaign planning and launch",
      "Content calendars and production",
      "Performance marketing consultation",
      "Monthly reporting",
    ],
    outcomes: [
      "A clear plan everyone on the team can follow",
      "Consistent, on-brand presence across channels",
      "Reporting that ties activity to business goals",
    ],
    workCategories: ["Marketing Campaigns", "Digital Growth"],
    enquiry: { route: "growth", label: "Discuss growth" },
  },
  {
    slug: "creative-production",
    index: "02",
    title: "Creative Production",
    seoTitle: "Commercial & Brand Film Production, Chennai",
    metaDescription:
      "Commercials, brand films, product shoots and motion graphics from NNUTS Media in Chennai: concept and pre-production through the shoot, edit and delivery.",
    short: "Commercials, films, product shoots, motion and editing.",
    scope: ["Commercials", "Brand films", "Product shoots", "Motion & editing"],
    headline: "From idea to final cut, done properly.",
    intro:
      "Commercials, brand films, product shoots and reels — planned for where they’ll actually run, shot with care, and cut for every format you need.",
    problems: [
      "Your product is premium. Your photos and videos aren’t.",
      "You need a commercial or brand film and don’t know where to start.",
      "Every piece of content looks like it came from a different brand.",
      "Production quotes and timelines feel like a black box.",
    ],
    forWho:
      "Founders and marketing teams commissioning a commercial, a brand film, product photography, or a steady stream of content for campaigns and social.",
    approach: [
      { title: "Brief & concept", body: "Nail the goal, the audience and where it’ll run. Then the idea — and how it’ll look and feel." },
      { title: "Pre-production", body: "Script, storyboard, casting, locations and shot lists, with a schedule and budget you can see." },
      { title: "The shoot", body: "Film, photography and behind-the-scenes, captured properly the first time." },
      { title: "Post & delivery", body: "Edit, motion, colour and sound — cut for every format and placement you need." },
    ],
    deliverables: [
      "TV and digital commercials",
      "Brand films",
      "Concept development and scripting",
      "Reels and ad films",
      "Product and lifestyle photography",
      "Motion graphics",
      "Editing and post-production",
      "Social cut-downs",
    ],
    outcomes: [
      "A finished asset ready for every placement",
      "Visual quality that matches the brand",
      "A reusable library of campaign content",
    ],
    workCategories: ["Video Production", "Marketing Campaigns"],
    enquiry: { route: "creative", label: "Start a creative project", service: "Commercial / brand film" },
  },
  {
    slug: "branding-design",
    index: "03",
    title: "Branding & Design",
    seoTitle: "Branding & Packaging Design in Chennai",
    metaDescription:
      "Brand identity, packaging, website and app design from NNUTS Media in Chennai, with guidelines and templates that keep every touchpoint consistent.",
    short: "Identity, packaging, web and app design, and collateral.",
    scope: ["Identity", "Packaging", "Web & app design", "Campaign design", "Collateral"],
    headline: "More than a logo. Built to hold up everywhere.",
    intro:
      "Identity, packaging and design systems built around a clear position — so every touchpoint looks like it came from the same confident company.",
    problems: [
      "The business has grown up. The brand hasn’t.",
      "Your packaging disappears on the shelf — and on the screen.",
      "Every campaign looks like it came from a different company.",
      "Your team and partners have nothing consistent to work from.",
    ],
    forWho:
      "New brands getting ready to launch, and established businesses whose identity, packaging or collateral hasn’t kept up with where they are now.",
    approach: [
      { title: "Discover", body: "Get to know the business, the audience, the competition — and what the brand needs to stand for." },
      { title: "Define", body: "Positioning, personality and a creative direction everything else follows." },
      { title: "Design", body: "Identity, packaging and key applications, tested where they’ll actually be seen." },
      { title: "Deliver", body: "Guidelines, master files and templates, so the brand stays consistent long after we hand it over." },
    ],
    deliverables: [
      "Brand identity and logo systems",
      "Packaging design",
      "Campaign design",
      "Brand guidelines",
      "Website design and wireframes",
      "App interfaces and user flows",
      "Print design and marketing collateral",
      "Reusable templates",
    ],
    outcomes: [
      "A distinctive, consistent identity",
      "Packaging designed to stand out where it’s sold",
      "Guidelines that keep every touchpoint on-brand",
    ],
    workCategories: ["Branding & Identity", "Packaging & Design"],
    enquiry: { route: "creative", label: "Start a branding project", service: "Brand identity" },
  },
];

export const getSolution = (slug: string) => solutions.find((s) => s.slug === slug);

/** Homepage "Problems we solve" — four business challenges linked to solutions (wireframe A). */
export const problems = [
  { label: "Brand growth", problem: "People scroll past us. Nobody remembers the name.", solution: "branding-design" },
  { label: "Marketing", problem: "We post every day. The phone still doesn’t ring.", solution: "growth-marketing" },
  { label: "Campaign launches", problem: "Something big is launching and nobody knows yet.", solution: "growth-marketing" },
  { label: "Creative production", problem: "Our product is premium. Our content isn’t.", solution: "creative-production" },
] as const;
