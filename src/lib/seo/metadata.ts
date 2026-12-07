import type { Metadata } from "next";
import { site } from "@/content/site";

interface PageMeta {
  /** Page-specific title. The site template appends " — NNUTS Media" unless `absoluteTitle` is used. */
  title?: string;
  /** Full title, used as-is (homepage, blog posts). Keep under ~60 characters. */
  absoluteTitle?: string;
  /** 120–160 characters reads best in results. */
  description: string;
  path: string;
  image?: { url: string; width: number; height: number; alt?: string };
  type?: "website" | "article";
  publishedTime?: string;
  /** Always false for placeholder-only pages. */
  index?: boolean;
}

/**
 * One place that builds a page's metadata so canonical, Open Graph and Twitter tags always agree.
 * Without an explicit image the file-based /opengraph-image (the default share card) is used.
 */
export function pageMetadata(m: PageMeta): Metadata {
  const ogTitle = m.absoluteTitle ?? `${m.title} — ${site.name}`;
  // A page-level openGraph object replaces the file-based share card, so always name an image explicitly.
  const image = m.image ?? { url: "/opengraph-image", width: 1200, height: 630, alt: `${site.name}: ${site.homeTitle.split("—")[1]?.trim() ?? "agency"}` };
  return {
    ...(m.absoluteTitle ? { title: { absolute: m.absoluteTitle } } : m.title ? { title: m.title } : {}),
    description: m.description,
    alternates: { canonical: m.path },
    openGraph: {
      title: ogTitle,
      description: m.description,
      type: m.type ?? "website",
      url: m.path,
      siteName: site.name,
      locale: "en_IN",
      ...(m.publishedTime ? { publishedTime: m.publishedTime } : {}),
      images: [{ url: image.url, width: image.width, height: image.height, alt: image.alt ?? ogTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: m.description,
      images: [image.url],
    },
    ...(m.index === false ? { robots: { index: false, follow: false } } : {}),
  };
}

/** Meta description for a case study: the project summary, extended with agency context when too short to stand alone. */
export function caseStudyDescription(summary: string, industry: string) {
  if (summary.length >= 120) return summary;
  const full = `${summary} A ${industry.toLowerCase()} case study by NNUTS Media, a Chennai growth and creative agency.`;
  return full.length <= 160 ? full : `${full.slice(0, full.lastIndexOf(" ", 157))}…`;
}
