import { AuditTool } from "@/components/audit/AuditTool";
import { FaqSection } from "@/components/sections/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { auditFaqs } from "@/content/faqs";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumb, faqPage, graph, webPage } from "@/lib/seo/schema";
import { Reveal } from "@/components/ui/Reveal";
import { ProjectCard } from "@/components/work/ProjectCard";
import { DIMENSIONS } from "@/lib/audit/rubric";
import { auditCapabilities } from "@/lib/audit/capabilities";
import { visibleProjects } from "@/content/projects";
import { site } from "@/content/site";

const DESCRIPTION =
  "An honest scorecard for your business Instagram across nine areas, with what to fix first. Public data where we can read it, your own answers where we can't.";

export const metadata = pageMetadata({ title: "9X Instagram Audit: Free First Read", description: DESCRIPTION, path: "/9x-audit" });

const AREA_NOTES: Record<string, string> = {
  positioning: "Is it instantly clear who you are and who you're for?",
  optimisation: "Name, bio, link and profile basics.",
  visual_identity: "Does the grid look like one, recognisable brand?",
  content_quality: "Craft, clarity and production standard.",
  content_strategy: "Formats, themes and the role each post plays.",
  engagement: "How people respond to what you publish.",
  consistency: "Posting rhythm over recent months.",
  conversion: "How easily a follower becomes a customer.",
  growth: "The biggest levers for the next quarter.",
};

export default function AuditPage() {
  const { live } = auditCapabilities();
  const related = visibleProjects(site.showPlaceholders).filter((p) => p.solution === "growth-marketing").slice(0, 2);

  return (
    <>
      <JsonLd
        data={graph(
          webPage("/9x-audit", { name: "9X Instagram Audit", description: DESCRIPTION, breadcrumb: true }),
          breadcrumb("/9x-audit", [{ name: "9X Audit", path: "/9x-audit" }]),
          faqPage("/9x-audit", auditFaqs),
        )}
      />
      <section className="container-x pb-20 pt-10 md:pb-28 md:pt-20">
        <div className="grid-12 gap-y-8">
          <p className="eyebrow col-span-12 text-muted md:col-span-3">The 9X Instagram Audit</p>
          <div className="col-span-12 md:col-span-9">
            <h1 className="max-w-[13ch] text-h1 font-semibold">
              Nine areas. One honest <span className="serif-accent text-signal-ink">first read.</span>
            </h1>
            <p className="mt-6 max-w-[54ch] text-lead text-muted">
              {live
                ? "Paste your business profile. We read what Instagram makes public, add a short self-check for what only you can tell us, then give you a scorecard and what to fix first. We say just as plainly what we couldn’t see."
                : "Paste your business profile and answer a short self-check. You get a scorecard across nine areas, the three things to fix first, and a plain note on what we couldn’t see."}{" "}
              Want the full picture? The crew does the complete audit by hand.
            </p>
          </div>
        </div>

        <div id="audit" className="mt-16 scroll-mt-28 border-t border-ink pt-10 md:mt-20 md:pt-14">
          <p className="eyebrow mb-6 text-muted">Step 01 · Paste your profile</p>
          <AuditTool live={live} />
        </div>
      </section>

      <section className="bg-paper-2">
        <div className="container-x py-24 md:py-32">
          <div className="grid-12 gap-y-10">
            <div className="col-span-12 md:col-span-4">
              <p className="eyebrow text-muted">What we look at</p>
              <h2 className="mt-6 max-w-[12ch] text-h2 font-semibold">The 9X framework</h2>
              <p className="mt-6 max-w-[38ch] text-muted">
                The quick verdict covers what public data and your own answers can genuinely show, each labelled
                &ldquo;Measured&rdquo; or &ldquo;Self-reported&rdquo;. Anything we can&rsquo;t judge is marked &ldquo;Not
                assessed&rdquo;. The detailed audit covers all nine by hand.
              </p>
            </div>
            <ol className="col-span-12 grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2 md:col-span-8 lg:grid-cols-3">
              {DIMENSIONS.map((d, i) => (
                <Reveal as="li" key={d.key} delay={(i % 3) * 60} className="flex min-h-44 flex-col justify-between bg-paper-2 p-6">
                  <span className="flex items-center justify-between text-sm tabular-nums text-muted">
                    {String(i + 1).padStart(2, "0")}
                    <span className="text-xs">{d.automatable ? "Measured" : "Self-check"}</span>
                  </span>
                  <span>
                    <span className="block text-lg font-semibold tracking-[-0.02em]">{d.label}</span>
                    <span className="mt-1 block text-sm text-muted">{AREA_NOTES[d.key]}</span>
                  </span>
                </Reveal>
              ))}
            </ol>
          </div>

          <div className="mt-20 grid gap-8 border-t border-line pt-10 md:grid-cols-3">
            {[
              ["Measured or self-reported, never blended", "Public data when we can read it, your own answers when we can't. Every area says which. We never ask for your password."],
              ["Nothing invented", "Reach, saves, audience and sales data are private. We don't estimate them from a link."],
              ["Score only when earned", "An overall score appears only when enough areas can genuinely be assessed, and says what it's based on."],
            ].map(([t, b]) => (
              <div key={t}>
                <p className="font-semibold">{t}</p>
                <p className="mt-2 text-muted">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <FaqSection eyebrow="About the audit" faqs={auditFaqs} />

      {related.length > 0 && (
        <section className="container-x py-24 md:py-32">
          <h2 className="text-h2 font-semibold">Growth work in practice</h2>
          <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-8">
            {related.map((p) => (
              <ProjectCard key={p.slug} project={p} aspect="4/3" />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
