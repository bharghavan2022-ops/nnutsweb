import type { MetadataRoute } from "next";
import { site } from "@/content/site";

/** Blocks all crawling until NEXT_PUBLIC_SITE_INDEXABLE=true is set at launch. */
export default function robots(): MetadataRoute.Robots {
  if (!site.indexable) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/"] },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
