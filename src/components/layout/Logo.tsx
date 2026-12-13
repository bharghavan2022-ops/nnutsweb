import { MARK_PATH, MARK_VIEWBOX } from "./mark";

/** The NNUTS Media mark. Takes the surrounding text colour and scales with font size. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex text-[1.35rem] leading-none ${className}`}>
      <svg role="img" aria-label="NNUTS Media" viewBox={MARK_VIEWBOX} fill="currentColor" className="h-[1.1em] w-auto">
        <path d={MARK_PATH} />
      </svg>
    </span>
  );
}
