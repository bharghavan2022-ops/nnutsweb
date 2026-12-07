import { describe, expect, it } from "vitest";
import { aboutFaqs, auditFaqs, solutionFaqs } from "@/content/faqs";
import { posts } from "@/content/posts";
import { projects } from "@/content/projects";
import { site } from "@/content/site";
import { solutions } from "@/content/solutions";
import { classifyTraffic } from "@/lib/analytics/referrer";
import { caseStudyDescription } from "@/lib/seo/metadata";
import { blogCollection, blogPosting, breadcrumb, faqPage, graph, organization, service, webPage, website, type Node } from "@/lib/seo/schema";

const SUFFIX = ` — ${site.name}`.length;

describe("titles and descriptions", () => {
  it("homepage title and site description fit in results", () => {
    expect(site.homeTitle.length).toBeLessThanOrEqual(60);
    expect(site.description.length).toBeGreaterThanOrEqual(120);
    expect(site.description.length).toBeLessThanOrEqual(160);
  });

  it("solution pages", () => {
    for (const s of solutions) {
      expect(s.seoTitle.length + SUFFIX, s.slug).toBeLessThanOrEqual(64);
      expect(s.metaDescription.length, s.slug).toBeGreaterThanOrEqual(120);
      expect(s.metaDescription.length, s.slug).toBeLessThanOrEqual(160);
    }
  });

  it("journal posts", () => {
    const titles = new Set<string>();
    for (const p of posts) {
      expect(p.seoTitle.length, p.slug).toBeLessThanOrEqual(60);
      expect(p.description.length, p.slug).toBeGreaterThanOrEqual(120);
      expect(p.description.length, p.slug).toBeLessThanOrEqual(160);
      expect(p.summary.length, p.slug).toBeGreaterThan(80);
      expect(p.cover.alt.length, p.slug).toBeGreaterThan(20);
      titles.add(p.seoTitle);
    }
    expect(titles.size).toBe(posts.length);
  });

  it("case studies get a descriptive, bounded meta description", () => {
    for (const p of projects.filter((x) => !x.placeholder)) {
      const d = caseStudyDescription(p.summary, p.industry);
      expect(d.length, p.slug).toBeGreaterThanOrEqual(100);
      expect(d.length, p.slug).toBeLessThanOrEqual(161);
    }
  });
});

describe("no unsourced statistics in journal posts", () => {
  it("contains no percentages, multipliers or 'research shows' claims", () => {
    for (const p of posts) {
      const text = JSON.stringify(p.body);
      expect(text, p.slug).not.toMatch(/\d\s?%|\d+x\b|\d(\.\d)? times|research shows|studies show/i);
      expect(text, p.slug).not.toMatch(/\bFID\b/); // replaced by INP in 2024
    }
  });
});

describe("structured data", () => {
  const pageNodes: Record<string, Node[]> = {
    "/": [webPage("/", { name: "Home", description: "d", about: true })],
    "/about": [webPage("/about", { name: "About", description: "d", breadcrumb: true }), breadcrumb("/about", [{ name: "About", path: "/about" }]), faqPage("/about", aboutFaqs)],
    "/9x-audit": [webPage("/9x-audit", { name: "A", description: "d", breadcrumb: true }), breadcrumb("/9x-audit", [{ name: "A", path: "/9x-audit" }]), faqPage("/9x-audit", auditFaqs)],
    "/blog": [webPage("/blog", { name: "B", description: "d", breadcrumb: true }), breadcrumb("/blog", [{ name: "B", path: "/blog" }]), blogCollection()],
    ...Object.fromEntries(
      solutions.map((s) => [
        `/solutions/${s.slug}`,
        [webPage(`/solutions/${s.slug}`, { name: s.title, description: "d", breadcrumb: true }), breadcrumb(`/solutions/${s.slug}`, [{ name: s.title, path: `/solutions/${s.slug}` }]), service(s), faqPage(`/solutions/${s.slug}`, solutionFaqs(s))],
      ]),
    ),
    ...Object.fromEntries(
      posts.map((p) => [
        `/blog/${p.slug}`,
        [webPage(`/blog/${p.slug}`, { name: p.title, description: p.description, breadcrumb: true }), breadcrumb(`/blog/${p.slug}`, [{ name: p.title, path: `/blog/${p.slug}` }]), blogPosting(p)],
      ]),
    ),
  };

  const siteNodes = [organization(), website()];

  it("every @id reference resolves to a node defined in the site graph or the page's own graph", () => {
    for (const [path, nodes] of Object.entries(pageNodes)) {
      const doc = graph(...siteNodes, ...nodes);
      const defined = new Set(doc["@graph"].map((n) => n["@id"]).filter(Boolean));
      // Services are defined on their own pages but referenced from the organization's catalog: allow that.
      for (const s of solutions) defined.add(`${site.url}/solutions/${s.slug}#service`);
      // Posts point at the Journal (defined on /blog), the same cross-page linking by @id.
      defined.add(`${site.url}/blog#blog`);
      const refs: string[] = [];
      const walk = (v: unknown, isRoot = true) => {
        if (Array.isArray(v)) return v.forEach((x) => walk(x, false));
        if (v && typeof v === "object") {
          const o = v as Record<string, unknown>;
          const keys = Object.keys(o);
          if (!isRoot && keys.length === 1 && keys[0] === "@id") refs.push(o["@id"] as string);
          else keys.forEach((k) => walk(o[k], false));
        }
      };
      doc["@graph"].forEach((n) => Object.values(n).forEach((v) => walk(v, false)));
      for (const r of refs) expect(defined.has(r), `${path} references ${r}`).toBe(true);
    }
  });

  it("serialises to valid JSON with no duplicate @ids", () => {
    for (const [path, nodes] of Object.entries(pageNodes)) {
      const doc = graph(...siteNodes, ...nodes);
      expect(() => JSON.parse(JSON.stringify(doc)), path).not.toThrow();
      const ids = doc["@graph"].map((n) => n["@id"]).filter(Boolean);
      expect(new Set(ids).size, path).toBe(ids.length);
    }
  });

  it("describes the company without fabricated ratings, reviews or counts", () => {
    const text = JSON.stringify(graph(...siteNodes));
    expect(text).not.toMatch(/aggregateRating|"review"|ratingValue|foundingDate|numberOfEmployees/);
  });

  it("FAQ markup matches the visible answers exactly (same source array)", () => {
    const node = faqPage("/about", aboutFaqs) as { mainEntity: { name: string; acceptedAnswer: { text: string } }[] };
    expect(node.mainEntity.map((q) => [q.name, q.acceptedAnswer.text])).toEqual(aboutFaqs.map((f) => [f.q, f.a]));
  });
});

describe("faqs", () => {
  it("every solution has answer-ready questions with real answers", () => {
    for (const s of solutions) {
      const faqs = solutionFaqs(s);
      expect(faqs.length).toBeGreaterThanOrEqual(4);
      for (const f of faqs) {
        expect(f.q.endsWith("?"), f.q).toBe(true);
        expect(f.a.length, f.q).toBeGreaterThan(40);
      }
    }
  });
});

describe("traffic source classification", () => {
  const host = "www.nnutsmedia.com";
  it("recognises AI assistants by referrer", () => {
    expect(classifyTraffic("https://chatgpt.com/", host)).toEqual({ channel: "ai_assistant", source: "chatgpt" });
    expect(classifyTraffic("https://www.perplexity.ai/search?q=x", host)).toEqual({ channel: "ai_assistant", source: "perplexity" });
    expect(classifyTraffic("https://gemini.google.com/app", host)).toEqual({ channel: "ai_assistant", source: "gemini" });
    expect(classifyTraffic("https://copilot.microsoft.com/", host)).toEqual({ channel: "ai_assistant", source: "copilot" });
    expect(classifyTraffic("https://claude.ai/chat", host)).toEqual({ channel: "ai_assistant", source: "claude" });
  });
  it("recognises AI by utm_source when the referrer is stripped", () => {
    expect(classifyTraffic(undefined, host, "chatgpt.com")).toEqual({ channel: "ai_assistant", source: "chatgpt" });
  });
  it("keeps Google search separate from Gemini", () => {
    expect(classifyTraffic("https://www.google.com/", host)).toEqual({ channel: "search", source: "google" });
    expect(classifyTraffic("https://www.google.co.in/", host)).toEqual({ channel: "search", source: "google" });
  });
  it("classifies social, internal, other referrals and direct", () => {
    expect(classifyTraffic("https://l.instagram.com/?u=x", host).channel).toBe("social");
    expect(classifyTraffic("https://www.nnutsmedia.com/work", host).channel).toBe("internal");
    expect(classifyTraffic("https://example.org/post", host)).toEqual({ channel: "referral", source: "example.org" });
    expect(classifyTraffic(undefined, host)).toEqual({ channel: "direct" });
    expect(classifyTraffic("not a url", host)).toEqual({ channel: "direct" });
  });
});
