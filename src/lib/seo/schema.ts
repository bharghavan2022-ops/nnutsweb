/**
 * Structured data (schema.org JSON-LD) builders.
 *
 * Every page contributes nodes to ONE linked entity graph using stable `@id`s:
 *   Organization (#organization) ← WebSite (#website) ← WebPage (<url>#webpage) ← Service / BlogPosting / …
 * Nodes reference each other by `@id` instead of repeating the company's details, so the
 * company is described once and consistently. Only facts that are also visible on the site
 * are included: no ratings, no reviews, no invented founding dates or counts.
 */
import { posts, type Post } from "@/content/posts";
import { team } from "@/content/proof";
import { site } from "@/content/site";
import { solutions, type Solution } from "@/content/solutions";
import type { Faq } from "@/content/faqs";

export type Node = Record<string, unknown>;

const abs = (path: string) => `${site.url}${path === "/" ? "" : path}`;

export const ids = {
  organization: `${site.url}/#organization`,
  website: `${site.url}/#website`,
  page: (path: string) => `${abs(path)}#webpage`,
  breadcrumb: (path: string) => `${abs(path)}#breadcrumb`,
  service: (slug: string) => `${site.url}/solutions/${slug}#service`,
  blog: `${site.url}/blog#blog`,
  faq: (path: string) => `${abs(path)}#faq`,
};

const ref = (id: string) => ({ "@id": id });

const areaServed = [
  { "@type": "City", name: site.contact.city },
  { "@type": "AdministrativeArea", name: site.contact.address?.region ?? "Tamil Nadu" },
  { "@type": "Country", name: "India" },
];

export function graph(...nodes: (Node | false | null | undefined)[]) {
  return { "@context": "https://schema.org", "@graph": nodes.filter(Boolean) as Node[] };
}

export function organization(): Node {
  const { contact } = site;
  const founder = team.find((m) => /founder/i.test(m.role));
  return {
    "@type": "ProfessionalService",
    "@id": ids.organization,
    name: site.name,
    alternateName: site.alternateName,
    url: site.url,
    description: site.definition,
    logo: `${site.url}/apple-icon`,
    image: `${site.url}/opengraph-image`,
    ...(contact.email ? { email: contact.email } : {}),
    ...(contact.phone ? { telephone: contact.phone.replace(/\s/g, "") } : {}),
    ...(contact.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: contact.address.street,
            addressLocality: contact.address.locality,
            addressRegion: contact.address.region,
            postalCode: contact.address.postalCode,
            addressCountry: contact.address.country,
          },
        }
      : {}),
    areaServed,
    knowsAbout: [...new Set(solutions.flatMap((s) => s.scope))],
    ...(founder ? { founder: { "@type": "Person", name: founder.name, jobTitle: founder.role } } : {}),
    ...(contact.email || contact.phone
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "sales",
            ...(contact.email ? { email: contact.email } : {}),
            ...(contact.phone ? { telephone: contact.phone.replace(/\s/g, "") } : {}),
            areaServed: "IN",
          },
        }
      : {}),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${site.name} services`,
      // Named here too, so a crawler reading one page knows what each service is.
      itemListElement: solutions.map((s) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", "@id": ids.service(s.slug), name: s.title, url: abs(`/solutions/${s.slug}`) },
      })),
    },
    ...(contact.socials.length ? { sameAs: contact.socials.map((s) => s.href) } : {}),
  };
}

export function website(): Node {
  return {
    "@type": "WebSite",
    "@id": ids.website,
    url: site.url,
    name: site.name,
    description: site.description,
    inLanguage: "en-IN",
    publisher: ref(ids.organization),
  };
}

export function webPage(path: string, opts: { name: string; description: string; type?: string; about?: boolean; breadcrumb?: boolean; datePublished?: string; image?: string }): Node {
  return {
    "@type": opts.type ?? "WebPage",
    "@id": ids.page(path),
    url: abs(path),
    name: opts.name,
    description: opts.description,
    inLanguage: "en-IN",
    isPartOf: ref(ids.website),
    ...(opts.about ? { about: ref(ids.organization) } : {}),
    ...(opts.breadcrumb ? { breadcrumb: ref(ids.breadcrumb(path)) } : {}),
    ...(opts.datePublished ? { datePublished: opts.datePublished } : {}),
    ...(opts.image ? { primaryImageOfPage: { "@type": "ImageObject", url: opts.image } } : {}),
  };
}

export function breadcrumb(path: string, trail: { name: string; path: string }[]): Node {
  return {
    "@type": "BreadcrumbList",
    "@id": ids.breadcrumb(path),
    itemListElement: [{ name: "Home", path: "/" }, ...trail].map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: abs(t.path),
    })),
  };
}

export function service(s: Solution): Node {
  return {
    "@type": "Service",
    "@id": ids.service(s.slug),
    name: s.title,
    description: s.intro,
    serviceType: s.scope,
    url: abs(`/solutions/${s.slug}`),
    provider: ref(ids.organization),
    areaServed,
    audience: { "@type": "Audience", audienceType: s.forWho },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `${s.title}: what you get`,
      itemListElement: s.deliverables.map((d) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: d } })),
    },
  };
}

export function faqPage(path: string, faqs: Faq[]): Node {
  return {
    "@type": "FAQPage",
    "@id": ids.faq(path),
    isPartOf: ref(ids.page(path)),
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

const wordCount = (p: Post) => p.body.map((b) => ("text" in b ? b.text : "items" in b ? b.items.join(" ") : "")).join(" ").split(/\s+/).filter(Boolean).length;

export function blogPosting(p: Post): Node {
  const path = `/blog/${p.slug}`;
  return {
    "@type": "BlogPosting",
    "@id": `${abs(path)}#article`,
    headline: p.title,
    description: p.description,
    datePublished: p.published,
    dateModified: p.published,
    inLanguage: "en-IN",
    articleSection: p.category,
    wordCount: wordCount(p),
    image: abs(p.cover.src),
    url: abs(path),
    mainEntityOfPage: ref(ids.page(path)),
    isPartOf: ref(ids.blog),
    author: ref(ids.organization),
    publisher: ref(ids.organization),
  };
}

export function blogCollection(): Node {
  return {
    "@type": "Blog",
    "@id": ids.blog,
    url: abs("/blog"),
    name: `${site.name} Journal`,
    publisher: ref(ids.organization),
    blogPost: posts.map((p) => ({ "@type": "BlogPosting", "@id": `${abs(`/blog/${p.slug}`)}#article`, headline: p.title, url: abs(`/blog/${p.slug}`), datePublished: p.published })),
  };
}
