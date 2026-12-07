import Link from "next/link";
import { AuditEntry } from "@/components/audit/AuditEntry";
import { TrackedLink } from "@/components/analytics/Analytics";
import { CtaBand } from "@/components/sections/CtaBand";
import { Arrow, LinkButton } from "@/components/ui/Button";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { PlaceholderTag } from "@/components/ui/Placeholder";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ProjectCard } from "@/components/work/ProjectCard";
import { clients, stats, testimonials } from "@/content/proof";
import { featuredProjects, visibleProjects } from "@/content/projects";
import { site } from "@/content/site";
import { problems, solutions } from "@/content/solutions";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { graph, webPage } from "@/lib/seo/schema";

export const metadata = pageMetadata({ absoluteTitle: site.homeTitle, description: site.description, path: "/" });

export default function Home() {
  const featured = featuredProjects().filter((p) => site.showPlaceholders || !p.placeholder);
  const shownInFeatured = new Set(featured.slice(0, 4).map((p) => p.slug));
  const heroWork = visibleProjects(site.showPlaceholders)
    .filter((p) => !shownInFeatured.has(p.slug) && (p.cover ?? p.hero).kind !== "placeholder")
    .slice(0, 4);
  // Unconfirmed stats appear only in review mode; at launch only confirmed ones remain.
  const shownStats = stats.filter((s) => s.confirmed || site.showPlaceholders);

  return (
    <>
      <JsonLd data={graph(webPage("/", { name: site.homeTitle, description: site.description, about: true }))} />
      {/* 01 — Hero: positioning line + showreel, Explore Work / Let's Talk */}
      <section className="container-x pb-16 pt-10 md:pb-24 md:pt-20">
        <div className="grid-12 gap-y-10">
          <p className="eyebrow col-span-12 text-muted">Branding. Content. Creative.</p>
          {/* NNUTS' existing tagline from nnutsmedia.com — still subject to the brief's headline approval */}
          <h1 className="col-span-12 max-w-[13ch] text-display font-semibold">
            For brands that don&rsquo;t like being <span className="serif-accent text-signal-ink">ignored.</span>
          </h1>
          <div className="col-span-12 flex flex-col gap-8 md:col-span-7 md:col-start-6 lg:col-span-5 lg:col-start-8">
            <p className="text-lead text-muted">
              We plan the marketing, shoot the content and build the brand — then make sure people actually stop for it.
              No half-baked ideas. No &ldquo;this should do.&rdquo;
            </p>
            <div className="flex flex-wrap gap-3">
              <LinkButton href="/work" size="lg">Explore work</LinkButton>
              <LinkButton href="/contact" size="lg" variant="secondary">Let&rsquo;s talk</LinkButton>
            </div>
          </div>
        </div>
        {/* Real work up front. Featured Work below shows the other four, so the homepage covers all eight. */}
        <ul aria-label="Recent work" className="mt-14 grid grid-cols-2 gap-2 md:mt-20 md:grid-cols-4 md:gap-3">
          {heroWork.map((p, i) => (
            <li key={p.slug}>
              <Link href={`/work/${p.slug}`} className="group block">
                <MediaFrame
                  media={p.cover ?? p.hero}
                  priority={i < 2}
                  hoverZoom
                  sizes="(min-width: 768px) 25vw, 50vw"
                />
                <span className="sr-only">{p.title} case study</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* In short: one plain definition of the company (same text as About, llms.txt and structured data),
          with links to each service: the answer to "what does NNUTS Media do?" */}
      <section className="border-t border-line">
        <div className="container-x py-14 md:py-20">
          <div className="grid-12 gap-y-6">
            <h2 className="eyebrow col-span-12 text-muted md:col-span-3">In short</h2>
            <div className="col-span-12 md:col-span-9">
              <p className="max-w-[40ch] text-h3 font-medium">{site.definition}</p>
              <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-2">
                {solutions.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/solutions/${s.slug}`} className="link-underline hit-area font-medium">
                      {s.title}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/about" className="link-underline hit-area font-medium">About the crew</Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 02 — Problems we solve */}
      <section className="border-t border-line">
        <div className="container-x py-24 md:py-32">
          <SectionHeader index="01" eyebrow="Problems we solve" title={<>Good brands get scrolled past. <span className="serif-accent">Sound familiar?</span></>} />
          <ul className="mt-14 border-t border-line md:mt-20">
            {problems.map((p, i) => {
              const s = solutions.find((x) => x.slug === p.solution)!;
              return (
                <Reveal as="li" key={p.label} delay={i * 60} className="border-b border-line">
                  <TrackedLink
                    href={`/solutions/${s.slug}`}
                    event="solution_cta_click"
                    params={{ solution: s.slug, placement: "home_problems" }}
                    className="group grid-12 items-baseline gap-y-2 py-7 transition-colors md:py-9"
                  >
                    <span className="eyebrow col-span-12 text-muted md:col-span-3">{p.label}</span>
                    <span className="col-span-12 text-2xl font-medium tracking-[-0.03em] transition-colors duration-300 group-hover:text-signal-ink md:col-span-6 md:text-[2rem] md:leading-tight">
                      {p.problem}
                    </span>
                    <span className="col-span-12 flex items-center gap-3 text-sm text-muted transition-colors group-hover:text-ink md:col-span-3 md:justify-end">
                      {s.title} <Arrow />
                    </span>
                  </TrackedLink>
                </Reveal>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 03 — Featured work: projects dominate the page */}
      {featured.length > 0 && (
        <section className="border-t border-line">
          <div className="container-x py-24 md:py-32">
            <SectionHeader
              index="02"
              eyebrow="Selected work"
              title="Proof, not promises."
              intro="Real brands, real briefs. What was broken, what we did about it, and what happened next."
              action={<LinkButton href="/work" variant="secondary">View all work</LinkButton>}
            />
            <div className="mt-14 grid-12 gap-y-16 md:mt-20 md:gap-y-28">
              {featured.slice(0, 4).map((p, i) => {
                const layout = [
                  "col-span-12 md:col-span-7",
                  "col-span-12 md:col-span-5 md:mt-40",
                  "col-span-12 md:col-span-5",
                  "col-span-12 md:col-span-7 md:mt-32",
                ][i];
                const aspect = ["4/3", "4/5", "4/5", "4/3"][i];
                return (
                  <Reveal key={p.slug} className={layout}>
                    <ProjectCard project={p} aspect={aspect} size={i % 3 === 0 ? "lg" : "md"} />
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 04 — Solutions */}
      <section className="bg-paper-2">
        <div className="container-x py-24 md:py-32">
          <SectionHeader index="03" eyebrow="Solutions" title={<>Strategy, content, craft. <span className="serif-accent">One crew.</span></>} />
          <div className="mt-14 grid gap-px overflow-hidden border border-line bg-line md:mt-20 md:grid-cols-3">
            {solutions.map((s, i) => (
              <Reveal key={s.slug} delay={i * 80} className="bg-paper-2">
                <TrackedLink
                  href={`/solutions/${s.slug}`}
                  event="solution_cta_click"
                  params={{ solution: s.slug, placement: "home_solutions" }}
                  className="group flex h-full flex-col justify-between gap-16 p-7 transition-colors duration-300 hover:bg-paper md:p-10"
                >
                  <div>
                    <span className="eyebrow tabular-nums text-muted">{s.index}</span>
                    <h3 className="mt-6 text-h3 font-semibold">{s.title}</h3>
                    <p className="mt-4 text-muted">{s.short}</p>
                  </div>
                  <div>
                    <ul className="flex flex-wrap gap-2">
                      {s.scope.map((x) => (
                        <li key={x} className="rounded-full border border-line px-3 py-1 text-sm">{x}</li>
                      ))}
                    </ul>
                    <span className="mt-8 flex items-center gap-3 font-medium">
                      Explore {s.title} <Arrow />
                    </span>
                  </div>
                </TrackedLink>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 05 — 9X Audit entry: distinct from the rest of the page */}
      <section className="bg-ink text-paper">
        <div className="container-x py-24 md:py-32">
          <div className="grid-12 gap-y-12">
            <Reveal className="col-span-12 lg:col-span-6">
              <p className="eyebrow text-muted-dark">04 &nbsp; The 9X Instagram Audit</p>
              <h2 className="mt-6 max-w-[14ch] text-h1 font-semibold">
                How is your Instagram <span className="serif-accent text-signal">really</span> doing?
              </h2>
              <p className="mt-6 max-w-[46ch] text-lead text-muted-dark">
                Paste your business profile. Get a straight read across nine areas — what&rsquo;s working, what isn&rsquo;t,
                and what we couldn&rsquo;t see. No guesses dressed up as scores.
              </p>
            </Reveal>
            <Reveal delay={120} className="col-span-12 flex items-end lg:col-span-5 lg:col-start-8">
              <div className="w-full">
                <AuditEntry />
                <Link href="/9x-audit" className="link-underline hit-area mt-2 inline-block text-sm text-muted-dark hover:text-paper">
                  How the audit works
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* 06 — Credibility: approved logos, results and testimonials only */}
      <section>
        <div className="container-x py-24 md:py-32">
          <SectionHeader index="05" eyebrow="Clients & results" title="Trusted by brands that need the work to land." />

          <Reveal className="mt-14 md:mt-20">
            <p className="eyebrow text-muted">Brands we&rsquo;ve worked with</p>
            <ul className="mt-6 flex flex-wrap gap-x-10 gap-y-3 border-y border-line py-8 text-2xl font-semibold tracking-[-0.03em] md:gap-x-14 md:text-[2rem]">
              {clients.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </Reveal>

          {shownStats.length > 0 && (
            <Reveal className="mt-14">
              <dl className="grid grid-cols-2 gap-8 md:grid-cols-4">
                {shownStats.map((s) => (
                  <div key={s.label} className="flex flex-col-reverse border-t border-ink pt-4">
                    <dt className="mt-2 text-muted">{s.label}</dt>
                    <dd className="text-h2 font-semibold">{s.value}</dd>
                  </div>
                ))}
              </dl>
              {shownStats.some((s) => !s.confirmed) && (
                <PlaceholderTag className="mt-6 text-muted">Stats from current site — confirm source before launch</PlaceholderTag>
              )}
            </Reveal>
          )}

          <div className="mt-20 grid gap-px overflow-hidden border border-line bg-line md:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal as="figure" key={t.name} delay={i * 80} className="flex flex-col justify-between gap-10 bg-paper p-7 md:p-9">
                <blockquote className="text-lg leading-snug tracking-[-0.01em]">
                  <span aria-hidden className="serif-accent mr-1 text-3xl leading-none text-signal">&ldquo;</span>
                  {t.quote}
                </blockquote>
                <figcaption>
                  <p className="font-semibold">{t.name}</p>
                  <p className="text-sm text-muted">
                    {t.role}, {t.company}
                  </p>
                </figcaption>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 07 — Close: two routes */}
      <CtaBand
        eyebrow="Start a conversation"
        title={<>Ready to stop being scrolled past?</>}
        body="Tell us where you are. Ongoing growth or a one-off creative project — each has its own short brief, so the right person picks it up."
        primary={{ href: "/contact?type=growth", label: "Discuss growth" }}
        secondary={{ href: "/contact?type=creative", label: "Start a creative project" }}
      />
    </>
  );
}
