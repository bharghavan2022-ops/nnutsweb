import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TrackOnMount } from "@/components/analytics/Analytics";
import { CtaBand } from "@/components/sections/CtaBand";
import { JsonLd } from "@/components/seo/JsonLd";
import { Arrow } from "@/components/ui/Button";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { PlaceholderTag } from "@/components/ui/Placeholder";
import { Reveal } from "@/components/ui/Reveal";
import { ProjectCard } from "@/components/work/ProjectCard";
import { getProject, relatedProjects, visibleProjects, type Media } from "@/content/projects";
import { site } from "@/content/site";
import { getSolution } from "@/content/solutions";
import { caseStudyDescription, pageMetadata } from "@/lib/seo/metadata";
import { breadcrumb, graph, ids, webPage } from "@/lib/seo/schema";

type Props = { params: Promise<{ slug: string }> };

/** Width ÷ height of a media item's aspect string ("1226/990" → 1.24). */
const ratio = (m: Media) => {
  const [w, h] = (m.aspect ?? "4/5").split("/").map(Number);
  return w / (h || 1);
};

export const dynamicParams = false;

export function generateStaticParams() {
  return visibleProjects(site.showPlaceholders).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  const share = project.cover ?? project.hero;
  return pageMetadata({
    title: `${project.title}: ${project.industry} Case Study`,
    description: caseStudyDescription(project.summary, project.industry),
    path: `/work/${project.slug}`,
    type: "article",
    ...(share.kind === "image" ? { image: { url: share.src, width: share.width, height: share.height, alt: share.alt } } : {}),
    // Placeholder stories must never be indexed.
    ...(project.placeholder ? { index: false } : {}),
  });
}
export default async function ProjectPage({ params }: Props) {
  const project = getProject((await params).slug);
  if (!project || (project.placeholder && !site.showPlaceholders)) notFound();

  const solution = getSolution(project.solution)!;
  const related = relatedProjects(project).filter((p) => site.showPlaceholders || !p.placeholder);
  const route = solution.enquiry.route;
  const { outcome } = project;

  const path = `/work/${project.slug}`;
  const description = caseStudyDescription(project.summary, project.industry);
  const jsonLd = graph(
    webPage(path, { name: `${project.title}: ${project.industry} case study`, description, breadcrumb: true }),
    breadcrumb(path, [{ name: "Work", path: "/work" }, { name: project.title, path }]),
    {
      "@type": "CreativeWork",
      "@id": `${site.url}${path}#work`,
      name: `${project.title}: ${project.industry} case study`,
      description: project.summary,
      genre: project.categories,
      about: { "@type": "Organization", name: project.client },
      locationCreated: project.location,
      creator: { "@id": ids.organization },
      mainEntityOfPage: { "@id": ids.page(path) },
      url: `${site.url}${path}`,
    },
  );
  return (
    <article>
      <TrackOnMount event="project_view" params={{ project: project.slug, solution: project.solution }} />
      {!project.placeholder && <JsonLd data={jsonLd} />}

      {/* Title */}
      <header className="container-x pb-12 pt-10 md:pb-16 md:pt-20">
        <nav aria-label="Breadcrumb" className="eyebrow flex flex-wrap items-center gap-3 text-muted">
          <Link href="/work" className="link-underline hit-area hover:text-ink">Work</Link>
          <span aria-hidden>/</span>
          <span>{project.industry}</span>
          {project.placeholder && <PlaceholderTag className="ml-2" />}
          {project.needsReview && site.showPlaceholders && <PlaceholderTag className="ml-2">Confirm before launch</PlaceholderTag>}
        </nav>
        <h1 className="mt-8 max-w-[16ch] text-display font-semibold">{project.title}</h1>
        <p className="mt-8 max-w-[52ch] text-lead text-muted">{project.summary}</p>
      </header>

      {/* Hero visual: wide shots run full-width; standard covers are centred so they fit the viewport */}
      <div className="container-x">
        {project.hero.kind === "placeholder" ? (
          <MediaFrame media={project.hero} aspect="16/9" priority className="max-md:aspect-[4/5]!" />
        ) : (
          <div className={ratio(project.hero) >= 1.45 ? "" : "mx-auto max-w-5xl"}>
            <MediaFrame media={project.hero} priority sizes="(min-width: 1440px) 1344px, 100vw" />
          </div>
        )}
      </div>

      {/* Client · Industry · Location · Scope */}
      <section aria-label="Project details" className="container-x">
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-4">
          {[
            ["Client", project.client],
            ["Industry", project.industry],
            ["Market", project.location],
            ["Scope", project.scope.join(", ")],
          ].map(([k, v]) => (
            <div key={k} className="border-line py-6 pr-4 even:border-l even:pl-4 md:border-l md:pl-6 md:first:border-l-0 md:first:pl-0">
              <dt className="eyebrow text-muted">{k}</dt>
              <dd className="mt-2 font-medium tracking-[-0.01em]">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 01 The challenge */}
      <section className="container-x pt-24 md:pt-32">
        <Reveal className="grid-12 gap-y-6">
          <p className="eyebrow col-span-12 flex gap-3 text-muted md:col-span-3">
            <span className="tabular-nums">01</span> The challenge
          </p>
          <div className="col-span-12 md:col-span-8">
            <p className="text-h3 font-medium">{project.challenge.lead}</p>
            <ul className="mt-10 grid gap-x-8 sm:grid-cols-2">
              {project.challenge.points.map((pt) => (
                <li key={pt} className="flex gap-3 border-t border-line py-4 text-[1.02rem]">
                  <span aria-hidden className="mt-2.5 size-1.5 shrink-0 rounded-full bg-ink/40" />
                  {pt}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* 02 Our thinking */}
      <section className="container-x py-24 md:py-32">
        <Reveal className="grid-12 gap-y-6">
          <p className="eyebrow col-span-12 flex gap-3 text-muted md:col-span-3">
            <span className="tabular-nums">02</span> Our thinking
          </p>
          <div className="col-span-12 space-y-6 md:col-span-7">
            {project.thinking.map((para, i) => (
              <p key={i} className={i === 0 ? "text-h3 font-medium" : "text-lead text-ink/75"}>
                {para}
              </p>
            ))}
          </div>
        </Reveal>
      </section>

      {/* 03 Execution: what we did + media */}
      <section aria-labelledby="execution" className="container-x">
        <div className="grid-12 gap-y-6">
          <p id="execution" className="eyebrow col-span-12 flex gap-3 text-muted md:col-span-3">
            <span className="tabular-nums">03</span> What we did
          </p>
          <ol className="col-span-12 md:col-span-9">
            {project.actions.map((a, i) => (
              <Reveal as="li" key={a} delay={i * 50} className="flex gap-6 border-t border-line py-5 text-xl font-medium tracking-[-0.02em] last:border-b md:text-2xl">
                <span className="mt-1.5 text-sm tabular-nums text-muted">{String(i + 1).padStart(2, "0")}</span>
                {a}
              </Reveal>
            ))}
          </ol>
        </div>
        <div className="mt-14 grid-12 gap-y-8 md:mt-20 md:gap-y-12">
          {project.execution.map((e, i, all) => {
            const r = ratio(e.media);
            // Wide → full width. A lone item is centred (narrower if portrait). Pairs sit side by side.
            const cls =
              r >= 1.7
                ? "col-span-12"
                : all.filter((x) => ratio(x.media) < 1.7).length === 1
                  ? r < 1
                    ? "col-span-12 md:col-span-6 md:col-start-4"
                    : "col-span-12 md:col-span-8 md:col-start-3"
                  : "col-span-12 md:col-span-6";
            return (
              <Reveal key={i} delay={(i % 2) * 100} className={cls}>
                <figure>
                  <MediaFrame media={e.media} sizes={r >= 1.7 ? "100vw" : "(min-width: 768px) 60vw, 100vw"} />
                  {e.caption && <figcaption className="mt-3 text-sm text-muted">{e.caption}</figcaption>}
                </figure>
              </Reveal>
            );
          })}
        </div>
      </section>

      {/* 04 Outcome */}
      <section className="container-x py-24 md:py-32">
        <Reveal className="grid-12 gap-y-8">
          <p className="eyebrow col-span-12 flex gap-3 text-muted md:col-span-3">
            <span className="tabular-nums">04</span> Outcome
          </p>
          <div className="col-span-12 md:col-span-9">
            {outcome.metrics.length > 0 && (
              <dl className="mb-12 grid gap-8 sm:grid-cols-3">
                {outcome.metrics.map((m) => (
                  <div key={m.label} className="flex flex-col-reverse border-t border-ink pt-4">
                    <dt className="mt-2 text-muted">{m.label}</dt>
                    <dd className="text-h2 font-semibold">{m.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="max-w-[42ch] text-h3 font-medium">{outcome.text}</p>
            {!outcome.verified && outcome.metrics.length > 0 && (
              <p className="mt-6 text-sm text-muted">Figures as reported by {site.name}.</p>
            )}
          </div>
        </Reveal>
      </section>

      {/* Related work / next story */}
      {related.length > 0 && (
        <section className="border-t border-line">
          <div className="container-x py-24 md:py-32">
            <div className="flex items-end justify-between gap-6">
              <h2 className="text-h2 font-semibold">Next story</h2>
              <Link href="/work" className="group hidden items-center gap-3 font-medium md:flex">
                All work <Arrow />
              </Link>
            </div>
            <div className="mt-12 grid gap-12 md:grid-cols-2 md:gap-8">
              {related.map((p) => (
                <ProjectCard key={p.slug} project={p} aspect="4/3" />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA / start a similar project */}
      <CtaBand
        eyebrow={solution.title}
        title={route === "growth" ? "Want results like these for your brand?" : "Want something like this for your brand?"}
        body={`This project sits within our ${solution.title} work. Tell us about yours.`}
        primary={{
          href: `/contact?type=${route}${solution.enquiry.service ? `&service=${encodeURIComponent(solution.enquiry.service)}` : ""}&source=project-${project.slug}`,
          label: route === "growth" ? "Discuss growth" : "Start a similar project",
        }}
        secondary={{ href: `/solutions/${solution.slug}`, label: `About ${solution.title}` }}
      />
    </article>
  );
}
