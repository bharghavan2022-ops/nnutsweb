/** Visible marker for content that still needs real, approved information. */
export function PlaceholderTag({ children = "Placeholder", className = "" }: { children?: React.ReactNode; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-dashed border-current px-2.5 py-0.5 font-mono text-[0.68rem] font-medium uppercase tracking-[0.08em] ${className}`}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
