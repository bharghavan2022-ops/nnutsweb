import Link from "next/link";
import { AuditTool } from "@/components/audit/AuditTool";
import { auditCapabilities } from "@/lib/audit/capabilities";
import { pageMetadata } from "@/lib/seo/metadata";
import { Arrow, buttonClasses } from "@/components/ui/Button";

const { live } = auditCapabilities();

export const metadata = {
  ...pageMetadata({
    title: "Automated Instagram Profile Test",
    description: "A test of your business Instagram built only from the public information Instagram makes available.",
    path: "/9x-audit/automated",
  }),
  // Keep it out of search until it can actually read profiles.
  ...(live ? {} : { robots: { index: false, follow: true } }),
};

export default function AutomatedTestPage() {
  return (
    <section className="container-x pb-24 pt-10 md:pb-32 md:pt-20">
      <div className="grid-12 gap-y-8">
        <p className="eyebrow col-span-12 text-muted md:col-span-3">The automated test</p>
        <div className="col-span-12 md:col-span-9">
          <h1 className="max-w-[14ch] text-h1 font-semibold">
            Your profile, <span className="serif-accent text-signal-ink">read for you.</span>
          </h1>
          <p className="mt-6 max-w-[54ch] text-lead text-muted">
            No questions. It uses only what Instagram makes public for Business and Creator accounts: profile basics,
            posting rhythm and how people respond. It can&rsquo;t judge your visuals or see private numbers.
          </p>
        </div>
      </div>

      <div id="audit" className="mt-16 border-t border-ink pt-10 md:mt-20 md:pt-14">
        {live ? (
          <AuditTool mode="automated" />
        ) : (
          <div className="max-w-[60ch]">
            <h2 className="text-h2 font-semibold">Not switched on yet.</h2>
            <p className="mt-5 text-lead text-muted">
              We&rsquo;re still connecting to Instagram&rsquo;s official service, so we can&rsquo;t read profiles
              automatically today. The question audit works now and gives you a scorecard in a few minutes.
            </p>
            <Link href="/9x-audit#audit" className={buttonClasses("primary", "lg", "mt-8")}>
              Take the question audit <Arrow />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
