import type { Metadata } from "next";
import { CtaBand } from "@/components/sections/CtaBand";
import { WorkIndex } from "@/components/work/WorkIndex";
import { visibleProjects } from "@/content/projects";
import { site } from "@/content/site";

export const metadata: Metadata = {
  title: "Work",
  description: "Selected projects across marketing campaigns, video production, branding, packaging and digital growth — told as stories, from challenge to outcome.",
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  return (
    <>
      <section className="container-x pb-24 pt-10 md:pb-32 md:pt-20">
        <div className="grid-12 gap-y-8">
          <p className="eyebrow col-span-12 text-muted md:col-span-3">Work</p>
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
