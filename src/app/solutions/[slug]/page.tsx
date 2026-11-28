import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TrackedLink } from "@/components/analytics/Analytics";
import { CtaBand } from "@/components/sections/CtaBand";
import { Arrow, buttonClasses } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import { ProjectCard } from "@/components/work/ProjectCard";
import { visibleProjects } from "@/content/projects";
import { site } from "@/content/site";
import { getSolution, solutions } from "@/content/solutions";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => solutions.map((s) => ({ slug: s.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = getSolution((await params).slug);
  if (!s) return {};
  return {
    title: s.title,
    description: `${s.headline} ${s.short}`,
    alternates: { canonical: `/solutions/${s.slug}` },
    openGraph: { title: `${s.title} — ${site.name}`, description: s.headline },
  };
}

export default async function SolutionPage({ params }: Props) {
  const s = getSolution((await params).slug);
  if (!s) notFound();

  const work = visibleProjects(site.showPlaceholders)
    .filter((p) => p.solution === s.slug || p.categories.some((c) => s.workCategories.includes(c)))
    .slice(0, 2);

  const enquiryHref = `/contact?type=${s.enquiry.route}${s.enquiry.service ? `&service=${encodeURIComponent(s.enquiry.service)}` : ""}&source=solution-${s.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: s.title,
    description: s.intro,
    serviceType: s.scope,
    provider: { "@type": "Organization", name: site.name, url: site.url },
    url: `${site.url}/solutions/${s.slug}`,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Hero */}
      <section className="container-x pb-20 pt-10 md:pb-28 md:pt-20">
        <p className="eyebrow flex gap-3 text-muted">
          <span className="tabular-nums">{s.index}</span> Solutions / {s.title}
        </p>
        <h1 className="mt-8 max-w-[17ch] text-display font-semibold">{s.headline}</h1>
        <div className="mt-10 grid-12 gap-y-8">
          <p className="col-span-12 text-lead text-muted md:col-span-6">{s.intro}</p>
          <div className="col-span-12 flex flex-wrap items-start gap-3 md:col-span-5 md:col-start-8 md:justify-end">
            <TrackedLink href={enquiryHref} event="solution_cta_click" params={{ solution: s.slug, placement: "solution_hero" }} className={buttonClasses("primary", "lg")}>
              {s.enquiry.label} <Arrow />
            </TrackedLink>
          </div>
        </div>
      </section>

      {/* Problems it addresses */}
      <section className="bg-ink text-paper">
        <div className="container-x py-24 md:py-32">
          <div className="grid-12 gap-y-10">
            <h2 className="eyebrow col-span-12 text-muted-dark md:col-span-3">Sound familiar?</h2>
            <ul className="col-span-12 md:col-span-9">
              {s.problems.map((p, i) => (
                <Reveal as="li" key={p} delay={i * 60} className="flex gap-6 border-b border-line-dark py-6 text-h3 font-medium first:border-t">
                  <span className="mt-2 text-sm tabular-nums text-muted-dark">0{i + 1}</span>
                  {p}
                </Reveal>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Who it's for + approach */}
      <section className="container-x py-24 md:py-32">
        <Reveal className="grid-12 gap-y-6">
          <h2 className="eyebrow col-span-12 text-muted md:col-span-3">Who it&rsquo;s for</h2>
          <p className="col-span-12 text-h3 font-medium md:col-span-8">{s.forWho}</p>
        </Reveal>

        <div className="mt-24 grid-12 gap-y-10 md:mt-32">
          <h2 className="eyebrow col-span-12 text-muted md:col-span-3">How we approach it</h2>
          <ol className="col-span-12 grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2 md:col-span-9">
            {s.approach.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 70} className="bg-paper p-7 md:p-9">
                <span className="text-sm tabular-nums text-muted">Step {i + 1}</span>
                <h3 className="mt-6 text-2xl font-semibold tracking-[-0.03em]">{step.title}</h3>
                <p className="mt-3 text-muted">{step.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>

        <div className="mt-24 grid-12 gap-y-10 md:mt-32">
          <h2 className="eyebrow col-span-12 text-muted md:col-span-3">What you get</h2>
          <ul className="col-span-12 grid gap-x-8 sm:grid-cols-2 md:col-span-5">
            {s.deliverables.map((d) => (
              <li key={d} className="border-b border-line py-3">{d}</li>
            ))}
          </ul>
          <div className="col-span-12 md:col-span-4">
            <p className="eyebrow text-muted">What it&rsquo;s designed to achieve</p>
            <ul className="mt-4 space-y-3">
              {s.outcomes.map((o) => (
                <li key={o} className="flex gap-3">
                  <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-signal" />
                  {o}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Proof */}
      {work.length > 0 && (
        <section className="border-t border-line">
          <div className="container-x py-24 md:py-32">
            <h2 className="text-h2 font-semibold">{s.title} in practice</h2>
            <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-8">
              {work.map((p) => (
                <ProjectCard key={p.slug} project={p} aspect="4/3" />
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBand
        eyebrow={s.title}
        title={s.enquiry.route === "growth" ? "Let's talk about where growth should come from." : "Tell us what you want to make."}
        body={
          s.enquiry.route === "growth"
            ? "A short growth brief is enough to start: where you are, where you want to be, and roughly when."
            : "A few sentences about the project, the timeline and the budget range is enough to start."
        }
        primary={{ href: enquiryHref, label: s.enquiry.label }}
        secondary={s.slug === "growth-marketing" ? { href: "/9x-audit", label: "Try the 9X Audit" } : { href: "/work", label: "See the work" }}
      />
    </>
  );
}
