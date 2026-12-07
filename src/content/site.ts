/**
 * Site-wide content and settings. Everything marked PLACEHOLDER needs real,
 * approved information from NNUTS before launch.
 */

/**
 * Canonical origin for metadata, sitemap and structured data.
 * 1. NEXT_PUBLIC_SITE_URL if set explicitly.
 * 2. On Vercel: the project's production domain (system env). This becomes the custom
 *    domain automatically once nnutsmedia.com is attached — no setting to remember.
 * 3. Local development.
 */
export function siteOrigin(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const vercel = process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

export const site = {
  name: "NNUTS Media",
  shortName: "NNUTS",
  url: siteOrigin(),
  /** Homepage <title> (under 60 characters). */
  homeTitle: "NNUTS Media — Growth Marketing & Creative Agency in Chennai",

  /** Meta description / entity summary (kept under 160 characters). DRAFT positioning — the brief requires the headline to be approved. */
  description:
    "NNUTS Media is a Chennai growth marketing and creative agency: social media and campaigns, commercials and brand films, and branding and packaging design.",

  /**
   * One plain-language definition, reused verbatim on the homepage, About page, llms.txt and in structured data,
   * so people, search engines and AI systems all read the same description of the company.
   * Only facts already published on nnutsmedia.com: no founding year, team size or client counts.
   */
  definition:
    "NNUTS Media is a growth marketing and creative agency in Nungambakkam, Chennai, India. We plan and run social media and campaigns, produce commercials, brand films and product shoots, and design brand identities and packaging for businesses.",
  /** Short brand alias seen in the wild; helps entity matching. */
  alternateName: "NNUTS",

  /**
   * Show tagged placeholders for unapproved content (projects, clients, results).
   * Set NEXT_PUBLIC_SHOW_PLACEHOLDERS=false at launch: placeholder-only sections then disappear.
   */
  showPlaceholders: process.env.NEXT_PUBLIC_SHOW_PLACEHOLDERS !== "false",

  /** Search engines are blocked until this is explicitly turned on at launch. */
  indexable: process.env.NEXT_PUBLIC_SITE_INDEXABLE === "true",

  nav: [
    { href: "/work", label: "Work" },
    { href: "/solutions", label: "Solutions" },
    { href: "/9x-audit", label: "9X Audit" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ],

  /**
   * Contact channels — as published on nnutsmedia.com (imported Nov 2026).
   * Only rendered when filled in. WhatsApp isn't published anywhere, so it stays empty.
   * CONFIRM: accounts@ is the address the current site shows; a hello@/enquiries@ inbox may suit leads better.
   */
  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "accounts@nnutsmedia.com",
    phone: "+91 8939 759 063",
    whatsapp: "", // international format, digits only, e.g. "918939759063" — only if confirmed
    city: "Chennai",
    address: {
      street: "EPK Co-working space, Nungambakkam High Rd, Sadras, Nungambakkam",
      locality: "Chennai",
      region: "Tamil Nadu",
      postalCode: "600034",
      country: "IN",
    },
    socials: [
      { label: "Instagram", href: "https://www.instagram.com/nnutsmedia/" },
      { label: "LinkedIn", href: "https://www.linkedin.com/company/nnutsmedia" },
      { label: "YouTube", href: "https://www.youtube.com/channel/UCzBC96a_CZ6rjV5qy4ajy6g" },
      { label: "Facebook", href: "https://www.facebook.com/nnutsmedia" },
    ],
  } as ContactChannels,
};

interface ContactChannels {
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  address?: { street: string; locality: string; region: string; postalCode: string; country: string };
  socials: { label: string; href: string }[];
}

export const formatAddress = (a: NonNullable<ContactChannels["address"]>) =>
  `${a.street}, ${a.locality}, ${a.region} ${a.postalCode}`;
