import Link from "next/link";
import { formatAddress, site } from "@/content/site";
import { solutions } from "@/content/solutions";
import { LinkButton } from "@/components/ui/Button";
import { Logo } from "./Logo";

export function SiteFooter() {
  const { contact } = site;
  const hasChannels = contact.email || contact.phone || contact.whatsapp || contact.socials.length > 0;

  return (
    <footer className="bg-ink text-paper print:hidden">
      <div className="container-x py-16 md:py-20">
        <div className="grid-12 gap-y-12">
          {/* Each page ends with its own contextual CTA, so the footer stays a quiet sign-off. */}
          <div className="col-span-12 lg:col-span-6">
            <Logo className="text-[2rem] text-paper" />
            <p className="mt-6 max-w-[34ch] text-lg text-muted-dark">
              Branding. Content. Creative. For brands that don&rsquo;t like being ignored.
            </p>
            <LinkButton href="/contact" variant="inverse" className="mt-8">
              Let&rsquo;s talk
            </LinkButton>
          </div>

          <nav aria-label="Footer" className="col-span-12 grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5 lg:col-start-8">
            <div>
              <p className="eyebrow text-muted-dark">Explore</p>
              <ul className="mt-5 space-y-3">
                {site.nav.map((n) => (
                  <li key={n.href}>
                    <Link className="link-underline hit-area text-paper/85 hover:text-paper" href={n.href}>
                      {n.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link className="link-underline hit-area text-paper/85 hover:text-paper" href="/blog">
                    Journal
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="eyebrow text-muted-dark">Solutions</p>
              <ul className="mt-5 space-y-3">
                {solutions.map((s) => (
                  <li key={s.slug}>
                    <Link className="link-underline hit-area text-paper/85 hover:text-paper" href={`/solutions/${s.slug}`}>
                      {s.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {hasChannels && (
              <div>
                <p className="eyebrow text-muted-dark">Contact</p>
                <ul className="mt-5 space-y-3 [overflow-wrap:anywhere] text-paper/85">
                  {contact.email && (
                    <li>
                      <a className="link-underline hit-area hover:text-paper" href={`mailto:${contact.email}`}>
                        {/* If it has to wrap, wrap after the @, not mid-word. */}
                        {contact.email.split("@")[0]}@<wbr />
                        {contact.email.split("@")[1]}
                      </a>
                    </li>
                  )}
                  {contact.phone && (
                    <li>
                      <a className="link-underline hit-area hover:text-paper" href={`tel:${contact.phone.replace(/\s/g, "")}`}>{contact.phone}</a>
                    </li>
                  )}
                  {contact.whatsapp && (
                    <li>
                      <a className="link-underline hit-area hover:text-paper" href={`https://wa.me/${contact.whatsapp}`} rel="noopener" target="_blank">WhatsApp</a>
                    </li>
                  )}
                  {contact.socials.map((s) => (
                    <li key={s.href}>
                      <a className="link-underline hit-area hover:text-paper" href={s.href} rel="noopener" target="_blank">{s.label}</a>
                    </li>
                  ))}
                </ul>
                {contact.address && (
                  <address className="mt-6 max-w-[24ch] text-sm not-italic leading-relaxed text-muted-dark">{formatAddress(contact.address)}</address>
                )}
              </div>
            )}
          </nav>
        </div>

        <div className="mt-20 flex flex-col gap-6 border-t border-line-dark pt-8 text-sm text-muted-dark md:flex-row md:items-center md:justify-between">
          <span>{site.name}</span>
          <div className="flex flex-wrap gap-x-8 gap-y-2">
            <Link href="/privacy" className="link-underline hit-area hover:text-paper">Privacy</Link>
            <span>© {new Date().getFullYear()} {site.name}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
