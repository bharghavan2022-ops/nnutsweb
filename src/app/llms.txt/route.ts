import { posts } from "@/content/posts";
import { projects } from "@/content/projects";
import { formatAddress, site } from "@/content/site";
import { solutions } from "@/content/solutions";

export const dynamic = "force-static";

/**
 * /llms.txt — a plain-text map of the site for AI assistants and answer engines (llmstxt.org convention).
 * Generated from the same content the pages use, so it cannot drift. Adoption by AI systems is not
 * guaranteed or verified; it costs nothing and gives a clean, canonical summary of the company.
 */
export function GET() {
  const u = (path: string) => `${site.url}${path}`;
  const { contact } = site;
  const body = `# ${site.name}

> ${site.definition}

${site.name} is also written "${site.alternateName}". Website: ${site.url}

## Services
${solutions.map((s) => `- [${s.title}](${u(`/solutions/${s.slug}`)}): ${s.short} ${s.intro}`).join("\n")}

## Case studies
${projects
  .filter((p) => !p.placeholder)
  .map((p) => `- [${p.title}](${u(`/work/${p.slug}`)}): ${p.industry}. ${p.summary}`)
  .join("\n")}

## Journal
${posts.map((p) => `- [${p.title}](${u(`/blog/${p.slug}`)}) (${p.published}): ${p.description}`).join("\n")}

## About and tools
- [About ${site.name}](${u("/about")}): the crew, how we work and what we believe.
- [9X Instagram Audit](${u("/9x-audit")}): a free scorecard for a business Instagram profile across nine areas, built from the owner's own answers and labelled self-reported. A separate automated test for public data is at /9x-audit/automated.
- [Contact](${u("/contact")}): start a growth consultation or a creative project brief.

## Contact
- Email: ${contact.email}
- Phone: ${contact.phone}
${contact.address ? `- Address: ${formatAddress(contact.address)}\n` : ""}${contact.socials.map((s) => `- ${s.label}: ${s.href}`).join("\n")}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      // Mirrors robots.txt: nothing is indexable until launch.
      ...(site.indexable ? {} : { "X-Robots-Tag": "noindex, nofollow" }),
    },
  });
}
