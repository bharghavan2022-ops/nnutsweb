import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumb, graph, webPage } from "@/lib/seo/schema";
import { TrackedLink } from "@/components/analytics/Analytics";
import { CtaBand } from "@/components/sections/CtaBand";
import { Arrow } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { solutions } from "@/content/solutions";

const DESCRIPTION =
  "Growth and marketing, creative production, and branding and design: three disciplines run by one Chennai team, so strategy, content and brand pull the same way.";

export const metadata = pageMetadata({ title: "Growth, Creative & Branding Services", description: DESCRIPTION, path: "/solutions" });

export default function SolutionsPage() {
  return (
    <>
      <JsonLd
        data={graph(
          webPage("/solutions", { name: "Growth, creative and branding services", description: DESCRIPTION, type: "CollectionPage", breadcrumb: true }),
          breadcrumb("/solutions", [{ name: "Solutions", path: "/solutions" }]),
        )}
      />
      <section className="container-x pb-16 pt-10 md:pb-24 md:pt-20">
        <div className="grid-12 gap-y-8">
          <p className="eyebrow col-span-12 text-muted md:col-span-3">Solutions</p>
          <div className="col-span-12 md:col-span-9">
            <h1 className="max-w-[15ch] text-h1 font-semibold">
              Things we do. <span className="serif-accent">Properly.</span>
            </h1>
            <p className="mt-6 max-w-[54ch] text-lead text-muted">
              Most brand problems don&rsquo;t fit in one box. A launch needs a plan, a film and a look that holds it all
              together — so we keep all three under one roof, and nothing gets lost between agencies.
            </p>
          </div>
        </div>
      </section>

      <section className="container-x pb-24 md:pb-32">
        <ol className="border-t border-ink">
          {solutions.map((s, i) => (
            <Reveal as="li" key={s.slug} delay={i * 60} className="border-b border-line">
              <TrackedLink
                href={`/solutions/${s.slug}`}
                event="solution_cta_click"
                params={{ solution: s.slug, placement: "solutions_index" }}
                className="group grid-12 gap-y-6 py-10 md:py-14"
              >
                <span className="eyebrow col-span-2 tabular-nums text-muted md:col-span-1">{s.index}</span>
                <div className="col-span-10 md:col-span-5">
                  <h2 className="text-h2 font-semibold transition-colors duration-300 group-hover:text-signal-ink">{s.title}</h2>
                  <p className="mt-4 max-w-[40ch] text-lead text-muted">{s.headline}</p>
                </div>
                <ul className="col-span-10 col-start-3 flex flex-col gap-2 md:col-span-4 md:col-start-8">
                  {s.deliverables.map((d) => (
                    <li key={d} className="border-b border-line pb-2 text-[0.95rem]">{d}</li>
                  ))}
                </ul>
                <span className="col-span-12 flex items-start justify-end md:col-span-1">
                  <span className="flex size-12 items-center justify-center rounded-full border border-line transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-paper">
                    <Arrow />
                  </span>
                </span>
              </TrackedLink>
            </Reveal>
          ))}
        </ol>
      </section>

      <CtaBand
        eyebrow="Not sure where to start?"
        title="Not sure which one you need? Tell us the problem."
        primary={{ href: "/contact", label: "Start a conversation" }}
        secondary={{ href: "/9x-audit", label: "Try the 9X Audit" }}
      />
    </>
  );
}
