import Link from "next/link";
import { CtaBand }from "@/components/sections/CtaBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumb, graph, webPage } from "@/lib/seo/schema";
import { WorkIndex } from "@/components/work/WorkIndex";
import { visibleProjects } from "@/content/projects";
import { site } from "@/content/site";

const DESCRIPTION =
  "Selected NNUTS Media projects across marketing campaigns, video production, branding, packaging and digital growth, told as stories from challenge to outcome.";

export const metadata = pageMetadata({ title: "Work: Campaign, Film & Branding Case Studies", description: DESCRIPTION, path: "/work" });

export default function WorkPage() {
  const projects = visibleProjects(site.showPlaceholders).filter((p) => !p.placeholder);
  return (
    <>
      <JsonLd
        data={graph(
          webPage("/work", { name: "Case studies", description: DESCRIPTION, type: "CollectionPage", breadcrumb: true }),
          breadcrumb("/work", [{ name: "Work", path: "/work" }]),
          {
            "@type": "ItemList",
            itemListElement: projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: `${site.url}/work/${p.slug}`, name: p.title })),
          },
        )}
      />
      <section className="container-x pb-24 pt-10 md:pb-32 md:pt-20">
        <div className="grid-12 gap-y-8">
          <div className="col-span-12 md:col-span-3">
            <p className="eyebrow text-muted">Work</p>
            {/* Jump list: fills the rail beside the heading. Phones reach the cards quickly without it. */}
            <nav aria-label="All projects" className="mt-8 hidden md:block">
              <ol className="border-t border-line">
                {projects.map((p, i) => (
                  <li key={p.slug} className="border-b border-line">
                    <Link href={`/work/${p.slug}`} className="group flex items-baseline gap-3 py-2.5 text-[0.95rem] leading-snug">
                      <span aria-hidden className="text-xs tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</span>
                      <span className="underline-offset-4 group-hover:underline">{p.title}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
          <div className="col-span-12 md:col-span-9">
            <h1 className="max-w-[14ch] text-h1 font-semibold">
              Worked across industries. <span className="serif-accent">Same approach.</span>
            </h1>
            <p className="mt-6 max-w-[52ch] text-lead text-muted">
              Travel, catering, florists, home cinema, fashion, recruitment. Different briefs every time — but always the
              same question: what&rsquo;s holding this brand back, and what will actually fix it?
            </p>
          </div>
        </div>
        <div className="mt-14 md:mt-20">
          <h2 className="sr-only">Projects</h2>
          <WorkIndex projects={visibleProjects(site.showPlaceholders)} />
        </div>
      </section>
      <CtaBand
        eyebrow="Your project"
        title="Want your brand in this list?"
        body="Send a short brief. We'll come back with questions, an approach, and an honest take on time and budget."
        primary={{ href: "/contact?type=creative", label: "Start a creative project" }}
        secondary={{ href: "/contact?type=growth", label: "Discuss growth" }}
      />
    </>
  );
}
