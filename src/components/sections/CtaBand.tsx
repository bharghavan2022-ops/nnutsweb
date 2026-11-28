import type { ReactNode } from "react";
import { LinkButton } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

/** Contextual closing CTA. Each page passes its own invitation rather than one generic button. */
export function CtaBand({
  eyebrow,
  title,
  body,
  primary,
  secondary,
}: {
  eyebrow: string;
  title: ReactNode;
  body?: ReactNode;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="border-t border-line">
      <div className="container-x py-24 md:py-36">
        <Reveal className="grid-12 gap-y-10">
          <p className="eyebrow col-span-12 text-muted md:col-span-3">{eyebrow}</p>
          <div className="col-span-12 md:col-span-9">
            <h2 className="max-w-[17ch] text-h1 font-semibold">{title}</h2>
            {body && <p className="mt-6 max-w-[50ch] text-lead text-muted">{body}</p>}
            <div className="mt-10 flex flex-wrap gap-3">
              <LinkButton href={primary.href} size="lg">{primary.label}</LinkButton>
              {secondary && (
                <LinkButton href={secondary.href} size="lg" variant="secondary">
                  {secondary.label}
                </LinkButton>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
