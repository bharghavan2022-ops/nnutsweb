import Link from "next/link";
import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumb, graph, webPage } from "@/lib/seo/schema";
import { Arrow } from "@/components/ui/Button";
import { formatAddress, site } from "@/content/site";
import { CREATIVE_SERVICES, GROWTH_SERVICES } from "@/lib/leads/schema";

const DESCRIPTION =
  "Contact NNUTS Media in Chennai: choose a growth consultation for ongoing marketing or a creative project brief for a defined piece of work.";

export const metadata = pageMetadata({ title: "Start a Growth or Creative Project", description: DESCRIPTION, path: "/contact" });

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const ROUTES = {
  growth: {
    label: "Growth & marketing",
    title: "Growth consultation",
    body: "For ongoing marketing, social, campaigns and performance — usually a monthly retainer.",
  },
  creative: {
    label: "Creative project",
    title: "Creative project brief",
    body: "For a defined piece of work: a commercial, film, shoot, identity or packaging.",
  },
} as const;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ContactPage({ searchParams }: Props) {
  const sp = await searchParams;
  const type = one(sp.type) === "creative" ? "creative" : "growth";
  const serviceParam = one(sp.service);
  const services: readonly string[] = type === "growth" ? GROWTH_SERVICES : CREATIVE_SERVICES;
  const service = serviceParam && services.includes(serviceParam) ? serviceParam : "";
  const source = one(sp.source)?.slice(0, 80) ?? "contact";
  const { contact } = site;
  const channels = [
    contact.email && { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    contact.phone && { label: "Phone", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
    contact.whatsapp && { label: "WhatsApp", value: "Message us", href: `https://wa.me/${contact.whatsapp}` },
  ].filter(Boolean) as { label: string; value: string; href: string }[];

  return (
    <section className="container-x pb-24 pt-10 md:pb-32 md:pt-20">
      <JsonLd
        data={graph(
          webPage("/contact", { name: "Contact NNUTS Media", description: DESCRIPTION, type: "ContactPage", about: true, breadcrumb: true }),
          breadcrumb("/contact", [{ name: "Contact", path: "/contact" }]),
        )}
      />
      <div className="grid-12 gap-y-14">
        <div className="col-span-12 lg:col-span-5">
          <p className="eyebrow text-muted">Contact</p>
          <h1 className="mt-6 max-w-[11ch] text-h1 font-semibold">
            Ready to get <span className="serif-accent">started?</span>
          </h1>
          <p className="mt-6 max-w-[42ch] text-lead text-muted">
            Pick the route that fits. Each has a short brief that lands with the right person — not a generic inbox. It
            takes about three minutes.
          </p>

          <nav aria-label="Enquiry type" className="mt-10 grid gap-3">
            {(Object.keys(ROUTES) as (keyof typeof ROUTES)[]).map((key) => {
              const r = ROUTES[key];
              const active = key === type;
              return (
                <Link
                  key={key}
                  href={`/contact?type=${key}`}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`group block border p-5 transition-colors duration-300 md:p-6 ${active ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}
                >
                  <span className="flex items-center justify-between gap-4">
                    <span className="text-xl font-semibold tracking-[-0.02em]">{r.title}</span>
                    <span
                      aria-hidden
                      className={`flex size-5 items-center justify-center rounded-full border ${active ? "border-paper" : "border-ink/40"}`}
                    >
                      {active && <span className="size-2.5 rounded-full bg-signal" />}
                    </span>
                  </span>
                  <span className={`mt-2 block text-[0.95rem] ${active ? "text-paper/70" : "text-muted"}`}>{r.body}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Form comes straight after the route choice on phones; on desktop it sits beside both left blocks. */}
        <div className="col-span-12 lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1">
          <h2 className="sr-only">{ROUTES[type].title}</h2>
          {/* key resets form state when switching route */}
          <EnquiryForm key={type} route={type} defaults={{ service_type: service }} source={source} />
        </div>

        <div className="col-span-12 lg:col-span-5 lg:row-start-2">
          <div className="border-t border-line pt-8">
            <p className="eyebrow text-muted">Wondering about your Instagram?</p>
            <Link href="/9x-audit" className="group mt-3 flex items-center gap-3 text-lg font-medium">
              Run the free 9X Audit first <Arrow />
            </Link>
          </div>

          {channels.length > 0 && (
            <dl className="mt-10 grid gap-4 border-t border-line pt-8">
              {channels.map((c) => (
                <div key={c.label} className="flex justify-between gap-4">
                  <dt className="text-muted">{c.label}</dt>
                  <dd className="text-right">
                    <a href={c.href} className="link-underline hit-area">{c.value}</a>
                  </dd>
                </div>
              ))}
              {contact.address && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Studio</dt>
                  <dd className="max-w-[26ch] text-right">
                    <address className="not-italic">{formatAddress(contact.address)}</address>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
    </section>
  );
}
