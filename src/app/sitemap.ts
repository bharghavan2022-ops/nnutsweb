import type { MetadataRoute } from "next";
import { posts } from "@/content/posts";
import { projects } from "@/content/projects";
import { site } from "@/content/site";
import { solutions } from "@/content/solutions";

export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${site.url}${path}`;
  return [
    { url: url("/"), changeFrequency: "monthly", priority: 1 },
    { url: url("/work"), changeFrequency: "weekly", priority: 0.9 },
    { url: url("/solutions"), changeFrequency: "monthly", priority: 0.8 },
    ...solutions.map((s) => ({ url: url(`/solutions/${s.slug}`), changeFrequency: "monthly" as const, priority: 0.8 })),
    // Placeholder stories are never listed.
    ...projects.filter((p) => !p.placeholder).map((p) => ({ url: url(`/work/${p.slug}`), changeFrequency: "yearly" as const, priority: 0.7 })),
    { url: url("/9x-audit"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/blog"), changeFrequency: "weekly", priority: 0.6 },
    ...posts.map((p) => ({ url: url(`/blog/${p.slug}`), lastModified: p.published, changeFrequency: "yearly" as const, priority: 0.5 })),
    { url: url("/about"), changeFrequency: "yearly", priority: 0.6 },
    { url: url("/contact"), changeFrequency: "yearly", priority: 0.7 },
    { url: url("/privacy"), changeFrequency: "yearly", priority: 0.2 },
  ];
}
