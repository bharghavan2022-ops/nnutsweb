import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { posts } from "@/content/posts";

// Every post the old Wix blog published must survive the migration under the same slug,
// because /post/:slug redirects to /blog/:slug.
const OLD_SLUGS = [
  "modern-seo-strategy-why-traditional-tactics-are-failing-your-brand-in-2026",
  "digital-marketing-strategy-for-chennai-startups-where-to-invest-first",
  "why-your-business-needs-a-360-marketing-partner",
  "content-that-converts-content-strategies-that-drive-real-revenue-in-2026",
  "skipping-brand-strategy-is-costing-chennai-businesses-more-than-they-realise",
];

describe("migrated journal posts", () => {
  it("keeps every old slug", () => {
    expect(posts.map((p) => p.slug).sort()).toEqual([...OLD_SLUGS].sort());
  });

  it("is sorted newest first", () => {
    const dates = posts.map((p) => p.published);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("references images that exist in /public", () => {
    for (const p of posts) {
      const srcs = [p.cover.src, ...p.body.flatMap((b) => (b.type === "img" ? [b.src] : []))];
      for (const src of srcs) expect(existsSync(join(process.cwd(), "public", src)), src).toBe(true);
    }
  });

  it("has a body that starts with readable text and no leftover markup", () => {
    for (const p of posts) {
      expect(p.body.length).toBeGreaterThan(5);
      const text = JSON.stringify(p.body);
      expect(text).not.toMatch(/<[a-z]|&amp;|&nbsp;|•/);
    }
  });
});
