import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

/** Numbered editorial section header: index · eyebrow on the left, headline on the right. */
export function SectionHeader({
  index,
  eyebrow,
  title,
  intro,
  action,
  dark = false,
}: {
  index?: string;
  eyebrow: string;
  title: ReactNode;
  intro?: ReactNode;
  action?: ReactNode;
  dark?: boolean;
}) {
  return (
    <Reveal className="grid-12 gap-y-6">
      <div className={`col-span-12 flex gap-3 md:col-span-3 ${dark ? "text-muted-dark" : "text-muted"}`}>
        {index && <span className="eyebrow tabular-nums">{index}</span>}
        <span className="eyebrow">{eyebrow}</span>
      </div>
      <div className="col-span-12 md:col-span-9">
        <h2 className="max-w-[18ch] text-h2 font-semibold">{title}</h2>
        {(intro || action) && (
          <div className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            {intro && <p className={`max-w-[52ch] text-lead ${dark ? "text-muted-dark" : "text-muted"}`}>{intro}</p>}
            {action}
          </div>
        )}
      </div>
    </Reveal>
  );
}
