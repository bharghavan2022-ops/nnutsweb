"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Arrow, buttonClasses } from "@/components/ui/Button";

/** Segment error boundary: keeps the header/footer and offers a retry plus a way forward. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="container-x flex min-h-[70vh] flex-col justify-center py-24">
      <title>Something went wrong — NNUTS Media</title>
      <p className="eyebrow text-muted">Error</p>
      <h1 className="mt-6 max-w-[16ch] text-h1 font-semibold">
        Something went wrong <span className="serif-accent">on our side.</span>
      </h1>
      <p className="mt-6 max-w-[48ch] text-lead text-muted">
        Try again in a moment. If you were sending an enquiry, nothing was submitted, so it&rsquo;s safe to resend.
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className={buttonClasses("primary", "lg")}>
          Try again <Arrow />
        </button>
        <Link href="/" className={buttonClasses("secondary", "lg")}>
          Back to home
        </Link>
      </div>
    </section>
  );
}
