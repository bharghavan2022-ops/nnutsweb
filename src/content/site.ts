/**
 * Site-wide content and settings. Everything marked PLACEHOLDER needs real,
 * approved information from NNUTS before launch.
 */

export const site = {
  name: "NNUTS Media",
  shortName: "NNUTS",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** DRAFT positioning — the brief requires the key headline to be approved. */
  description:
    "NNUTS Media is a Chennai-based growth marketing and creative partner: social media and performance marketing, video and creative production, and branding & design.",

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
