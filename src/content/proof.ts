/**
 * Proof and people — imported from nnutsmedia.com (Nov 2026).
 * These are NNUTS' own published statements. Before launch, NNUTS should re-confirm
 * client permission for names/testimonials (brief: "secure client approvals").
 */

/** Portraits are square crops of the photos published on nnutsmedia.com (public/team). Swap in originals when available. */
export const team = [
  { name: "B Kirubakaran Jeswanth", role: "Founder & Creative Director", photo: "/team/kirubakaran-jeswanth.jpg" },
  { name: "Abigail Sunithi", role: "Production Head", photo: "/team/abigail-sunithi.jpg" },
  { name: "Cross Rajan", role: "DX / Automation Advisor", photo: "/team/cross-rajan.jpg" },
  { name: "Ajay Ramanathan", role: "Photographer & Videographer", photo: "/team/ajay-ramanathan.jpg" },
  { name: "Thangalakshmi T", role: "Marketing & Growth Associate", photo: "/team/thangalakshmi-t.jpg" },
  { name: "Arulraj M", role: "Visual Creative Editor", photo: "/team/arulraj-m.jpg" },
  { name: "Ramya Kalaichelvan", role: "Marketing & Growth Associate", photo: "/team/ramya-kalaichelvan.jpg" },
  { name: "Nikita M D’Rozario", role: "Visual Content Designer", photo: "/team/nikita-m-drozario.jpg" },
];

/** As published on the current site’s About page. */
export const crewIntro =
  "We’re the NNUTS crew, a bunch of creatives who are passionate about scaling businesses. We’ve got a diverse range of backgrounds and expertise, but we all share a love for all things creative. Together, we’re a tight-knit team that’s always up for a challenge and committed to delivering impacting results for our clients.";

export const testimonials = [
  {
    quote:
      "We have been working with NNUTS for the past two months, and the experience has been excellent. Their approach is very systematic and consistent. Whenever we reach out, they respond immediately and provide clear feedback.",
    name: "Latha Umanath",
    role: "Founder",
    company: "Thambulaaa Return Gifts",
  },
  {
    quote:
      "We partnered with NNUTS Media for our LinkedIn employee branding videos, and the experience has been nothing short of fantastic. They are highly professional, incredibly flexible, and truly understand the nuances of creative services like video editing and shooting.",
    name: "Sandheep S",
    role: "Head of Design",
    company: "Pickyourtrail",
  },
  {
    quote:
      "There is a complete shift in the team’s mindset, and the team is well coordinated. Ms Thangalakshmi has done a great job for us. Mr Jeswanth and Mr Ajay plan things perfectly.",
    name: "Rupen Raj J",
    role: "CEO",
    company: "Greentree Immigration",
  },
];

/** Clients named on the current site (portfolio + testimonials). Text only until logo permissions are confirmed. */
export const clients = [
  "Flythrills",
  "Arusuvai Arasu",
  "Wraps & Knots",
  "Homeflix",
  "Green Tree Immigration",
  "The Wilson’s Bespoke",
  "Thambulaaa",
  "Job Booster India",
  "Pickyourtrail",
];

/**
 * Aggregate claims from the current homepage. They can’t be traced to a source, so they’re
 * held back: shown (tagged) only in review mode, and hidden at launch unless `confirmed: true`.
 */
export const stats = [
  { value: "100+", label: "Brands worked with", confirmed: false },
  { value: "20K", label: "Creatives crafted", confirmed: false },
  { value: "25%+", label: "Engagement uplift", confirmed: false },
  { value: "10M+", label: "Views generated", confirmed: false },
];
