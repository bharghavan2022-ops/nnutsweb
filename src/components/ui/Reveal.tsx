import type { CSSProperties, ElementType, ReactNode } from "react";

/**
 * Marks content to fade up as it scrolls into view.
 *
 * This is a plain server-rendered element (no client JS per instance). A single
 * <RevealObserver/> in the root layout finds every [data-reveal-on-scroll] element and
 * animates the ones below the fold. Without JS, or with reduced motion, everything
 * is simply visible.
 */
export function Reveal({
  as: Tag = "div",
  delay = 0,
  className,
  children,
}: {
  as?: ElementType;
  delay?: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tag
      data-reveal-on-scroll=""
      className={className}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
