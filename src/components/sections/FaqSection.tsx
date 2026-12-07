import type { Faq } from "@/content/faqs";

/**
 * Plain, always-visible questions and answers (no accordion), so the answer text is real page
 * content for readers, search engines and AI systems alike. The matching FAQPage JSON-LD
 * is added by the page using the same `faqs` array, so markup and visible text cannot diverge.
 */
export function FaqSection({ eyebrow = "Common questions", faqs }: { eyebrow?: string; faqs: Faq[] }) {
  return (
    <section className="border-t border-line">
      <div className="container-x py-24 md:py-32">
        <div className="grid-12 gap-y-10">
          <h2 className="eyebrow col-span-12 text-muted md:col-span-3">{eyebrow}</h2>
          <div className="col-span-12 md:col-span-9">
            {faqs.map((f) => (
              <div key={f.q} className="border-t border-line py-7 last:border-b">
                <h3 className="text-xl font-semibold tracking-[-0.02em] md:text-2xl">{f.q}</h3>
                <p className="mt-3 max-w-[62ch] text-lg text-muted">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
