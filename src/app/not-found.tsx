import type { Metadata } from "next";
import { LinkButton } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <section className="container-x flex min-h-[70vh] flex-col justify-center py-24">
      <p className="eyebrow text-muted">404</p>
      <h1 className="mt-6 max-w-[14ch] text-h1 font-semibold">
        This page doesn&rsquo;t exist. <span className="serif-accent">The work does.</span>
      </h1>
      <div className="mt-10 flex flex-wrap gap-3">
        <LinkButton href="/work" size="lg">Explore work</LinkButton>
        <LinkButton href="/" size="lg" variant="secondary">Back to home</LinkButton>
      </div>
    </section>
  );
}
