import Image from "next/image";
import { CtaBand } from "@/components/sections/CtaBand";
import { FaqSection } from "@/components/sections/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { aboutFaqs } from "@/content/faqs";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumb, faqPage, graph, webPage } from "@/lib/seo/schema";
import { PlaceholderTag } from "@/components/ui/Placeholder";
import { Reveal } from "@/components/ui/Reveal";
import { crewIntro, team } from "@/content/proof";
import { site } from "@/content/site";

const DESCRIPTION =
  "Meet NNUTS Media, a Chennai growth marketing and creative agency: the crew of strategists, designers and filmmakers, how we work and what we believe.";

export const metadata = pageMetadata({ absoluteTitle: "About NNUTS Media — Chennai Growth & Creative Agency", description: DESCRIPTION, path: "/about" });

/** Principles in NNUTS' own voice (phrases from nnutsmedia.com) — DRAFT for NNUTS to approve. */
const principles = [
  { title: "No half-baked ideas.", body: "No “this should do.” Every design, every frame and every caption is there for a reason — or it doesn't go out." },
  { title: "Built to land, not just run.", body: "Good-looking is the easy part. We judge the work on whether people noticed it, saved it, talked about it — and whether it moved the business." },
  { title: "Straight about results.", body: "We show what we did and what happened. If we can't back a number up, we don't put it on the page." },
  { title: "Easy to work with.", body: "Clear plans, quick replies, straight answers. You should always know what's happening and why." },
  { title: "We take it personally.", body: "A team that genuinely cares. If a project doesn't feel right to us, it doesn't go out." },
  { title: "Ideas taken all the way.", body: "Good ideas are everywhere. Seeing them through to finished work is what sets us apart." },
];

const process = [
  { title: "Understand", body: "Your business, your audience, your competition — and what a win actually looks like." },
  { title: "Plan", body: "A focused strategy and creative direction, with priorities everyone has signed off." },
  { title: "Make", body: "Films, photos, design and campaigns, made to the standard your brand deserves." },
  { title: "Measure", body: "What worked, what didn't, and what we're doing about it next." },
];

export default function AboutPage() {
  return (
    <>
      <JsonLd
        data={graph(
          webPage("/about", { name: `About ${site.name}`, description: DESCRIPTION, type: "AboutPage", about: true, breadcrumb: true }),
          breadcrumb("/about", [{ name: "About", path: "/about" }]),
          faqPage("/about", aboutFaqs),
        )}
      />
      <section className="container-x pb-20 pt-10 md:pb-28 md:pt-20">
        <p className="eyebrow text-muted">About {site.name}</p>
        <h1 className="mt-8 max-w-[20ch] text-display font-semibold">
          Fun when it needs to be. <br className="hidden md:block" />
          <span className="serif-accent">Serious when it matters.</span>
        </h1>
        <div className="mt-12 grid-12 gap-y-6">
          <p className="col-span-12 text-lead text-muted md:col-span-6 md:col-start-7">
            Marketing, production and branding under one roof — so the plan, the content and the brand all pull the same
            way. We work best with businesses that want creative to do a job, and want proof that it did.
          </p>
        </div>
      </section>

      {/* Story — their own words; history/timeline must come from NNUTS, not be invented */}
      <section className="border-t border-line">
        <div className="container-x py-24 md:py-32">
          <div className="grid-12 gap-y-10">
            <div className="col-span-12 md:col-span-3">
              <p className="eyebrow text-muted">The crew</p>
            </div>
            <div className="col-span-12 md:col-span-9">
              <p className="max-w-[34ch] text-h3 font-medium">{crewIntro}</p>
              <p className="mt-6 text-lead text-muted">Based in {site.contact.city}, working with brands across South India and beyond.</p>
              {site.showPlaceholders && (
                <div className="mt-12">
                  <PlaceholderTag className="text-muted">Founding story & milestones pending</PlaceholderTag>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {["Founded", "Milestone", "Today"].map((m) => (
                      <div key={m} className="border-t border-dashed border-ink/30 pt-4">
                        <p className="text-sm text-muted">{m}</p>
                        <p className="mt-1 font-medium text-muted">Year — event</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
          <Reveal className="mt-16 grid-12">
            <figure className="col-span-12 md:col-span-6 md:col-start-4">
              <Image
                src="/team/crew.jpg"
                alt="Seven members of the NNUTS crew standing together in a bright, marble-floored atrium"
                width={554}
                height={554}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="aspect-square w-full object-cover"
              />
              <figcaption className="mt-3 text-sm text-muted">The NNUTS crew.</figcaption>
            </figure>
          </Reveal>
        </div>
      </section>

      <section className="bg-ink text-paper">
        <div className="container-x py-24 md:py-32">
          <div className="grid-12 gap-y-12">
            <div className="col-span-12 md:col-span-3">
              <p className="eyebrow text-muted-dark">What we believe</p>
            </div>
            <ol className="col-span-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 md:col-span-9">
              {principles.map((p, i) => (
                <Reveal as="li" key={p.title} delay={(i % 2) * 80} className="border-t border-line-dark pt-6">
                  <span className="text-sm tabular-nums text-muted-dark">0{i + 1}</span>
                  <h2 className="mt-4 text-h3 font-semibold">{p.title}</h2>
                  <p className="mt-3 max-w-[40ch] text-muted-dark">{p.body}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="container-x py-24 md:py-32">
        <div className="grid-12 gap-y-12">
          <div className="col-span-12 md:col-span-3">
            <p className="eyebrow text-muted">How we work</p>
          </div>
          <ol className="col-span-12 md:col-span-9">
            {process.map((s, i) => (
              <Reveal as="li" key={s.title} className="grid-12 items-baseline gap-y-2 border-t border-line py-8 last:border-b">
                <span className="col-span-2 text-sm tabular-nums text-muted md:col-span-1">0{i + 1}</span>
                <h3 className="col-span-10 text-h3 font-semibold md:col-span-4">{s.title}</h3>
                <p className="col-span-10 col-start-3 text-lead text-muted md:col-span-7 md:col-start-auto">{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="container-x py-24 md:py-32">
          <h2 className="text-h2 font-semibold">The people</h2>
          <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {team.map((m, i) => (
              <Reveal as="li" key={m.name} delay={(i % 4) * 60}>
                <div className="overflow-hidden bg-paper-2">
                  <Image
                    src={m.photo}
                    alt={`Portrait of ${m.name}, ${m.role}`}
                    width={400}
                    height={400}
                    sizes="(min-width: 1280px) 300px, (min-width: 768px) 22vw, 46vw"
                    className="aspect-square w-full object-cover"
                  />
                </div>
                <p className="mt-3 font-semibold tracking-[-0.01em]">{m.name}</p>
                <p className="text-sm text-muted">{m.role}</p>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <FaqSection eyebrow="About NNUTS Media" faqs={aboutFaqs} />

      <CtaBand
        eyebrow="Work with us"
        title="If this sounds like how you'd like to work, let's talk."
        primary={{ href: "/contact", label: "Start a conversation" }}
        secondary={{ href: "/work", label: "See the work" }}
      />
    </>
  );
}
