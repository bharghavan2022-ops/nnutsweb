import { team } from "./proof";
import { formatAddress, site } from "./site";
import { solutions, type Solution } from "./solutions";

export interface Faq {
  q: string;
  a: string;
}

const list = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items.at(-1)}` : (items[0] ?? ""));
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/**
 * Questions a buyer asks before getting in touch, answered ONLY from copy that already
 * appears elsewhere on the page or site (deliverables, process, audience, contact route).
 * Deriving them from the solution data means the FAQ can never drift from the page.
 * Pricing is not stated anywhere on the site, so the answer says that scope sets the cost.
 */
export function solutionFaqs(s: Solution): Faq[] {
  const isGrowth = s.enquiry.route === "growth";
  return [
    {
      q: `What does ${site.name}'s ${s.title.toLowerCase()} service include?`,
      a: `${list(s.deliverables.map(lower))}.`.replace(/^./, (c) => c.toUpperCase()),
    },
    { q: `Who is ${s.title.toLowerCase()} for?`, a: s.forWho },
    {
      q: `How does ${s.title.toLowerCase()} work?`,
      a: `It runs in four stages: ${list(s.approach.map((a) => a.title))}. ${s.approach.map((a) => `${a.title}: ${a.body}`).join(" ")}`,
    },
    {
      q: isGrowth ? "How is growth work priced?" : "How much does a creative project cost?",
      a: isGrowth
        ? "Growth work is usually a monthly retainer. The exact scope and cost depend on your channels and goals, so we agree them after reading your brief."
        : s.slug === "creative-production"
          ? "Cost depends on the scope, the formats and the timeline. Pre-production gives you a schedule and budget you can see before the shoot, and a short brief with your budget range is enough to start."
          : "Cost depends on the scope and the timeline. We agree both after reading your brief, and a short brief with your budget range is enough to start.",
    },
    {
      q: `How do I get started with ${s.title.toLowerCase()}?`,
      a: isGrowth
        ? "Send a short growth brief: where you are, where you want to be and roughly when. It goes to the right person, not a general inbox, and we reply with questions, an approach and an honest take on time and budget."
        : "Send a few sentences about the project, the timeline and the budget range. It goes to the right person, and we reply with questions, an approach and an honest take on time and budget.",
    },
  ];
}

const founder = team.find((m) => /founder/i.test(m.role));

/** About-page questions: the entity facts people and AI assistants ask first. */
export const aboutFaqs: Faq[] = [
  { q: "What is NNUTS Media?", a: site.definition },
  {
    q: "Where is NNUTS Media based?",
    a: `${site.name} is based in ${site.contact.city}, India${site.contact.address ? `, at ${formatAddress(site.contact.address)}` : ""}. We work with brands across South India and beyond.`,
  },
  {
    q: "What services does NNUTS Media offer?",
    a: `Three core services: ${list(solutions.map((s) => `${s.title} (${list(s.scope.map(lower))})`))}.`,
  },
  ...(founder ? [{ q: "Who leads NNUTS Media?", a: `${founder.name} is the ${founder.role}. The full crew is listed on this page.` }] : []),
  {
    q: "How do I start a project with NNUTS Media?",
    a: "Choose a route on the contact page: a growth consultation for ongoing marketing, or a creative project brief for a defined piece of work. Each has a short brief that lands with the right person.",
  },
];

/** 9X Audit questions, from the audit's documented behaviour (measured vs self-reported, nothing invented). */
export const auditFaqs: Faq[] = [
  {
    q: "What is the 9X Instagram Audit?",
    a: "A first read of a business Instagram profile across nine areas: positioning, profile optimisation, visual identity, content quality, content strategy, engagement, consistency, conversion and growth. You get a scorecard, the actions to start with, ordered by impact and effort, and a plain note on what we couldn't see.",
  },
  {
    q: "What data does the audit use?",
    a: "Two kinds, always labelled, from two separate checks. The question audit is self-reported: your own answers. The automated test is measured: public information Instagram makes available for professional accounts. We never ask for your password, and we don't estimate private data such as reach, saves, audience or sales from a link.",
  },
  {
    q: "How reliable is a self-reported score?",
    a: "It's as accurate as your answers. It's a structured checklist, not a measurement, and the page says so. Measured and self-reported areas are never blended within one area. The detailed audit checks the real profile and posts by hand.",
  },
  {
    q: "Why are some areas marked “Not assessed”?",
    a: "Areas we can neither measure nor get an answer for can't be scored honestly. The detailed audit, done by hand by the crew, covers all nine.",
  },
  {
    q: "When do I get an overall score?",
    a: "Only when enough areas can genuinely be assessed. The score is a plain average of those areas, and the result says how many were measured and how many are your own answers. Otherwise you get the individual findings without a made-up total.",
  },
];

export const allSolutionFaqs = Object.fromEntries(solutions.map((s) => [s.slug, solutionFaqs(s)]));
