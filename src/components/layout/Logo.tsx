/**
 * PLACEHOLDER wordmark set in the brand typeface. Replace with the approved
 * logo files once the identity direction is signed off (brief: "Before development starts").
 */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 text-[1.35rem] font-bold leading-none tracking-[-0.05em] ${className}`}>
      NNUTS
      <span aria-hidden className="inline-block size-2 translate-y-[-1px] rounded-full bg-signal" />{" "}
      <span className="serif-accent text-[1.2rem] font-normal tracking-[-0.01em]">Media</span>
    </span>
  );
}
