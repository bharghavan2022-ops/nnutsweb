import Image from "next/image";
import type { Media, Tone } from "@/content/projects";
import { InlineVideo } from "./InlineVideo";
import { PlaceholderTag } from "./Placeholder";

const tones: Record<Tone, { bg: string; fg: string }> = {
  ink: { bg: "bg-ink", fg: "text-paper" },
  signal: { bg: "bg-signal", fg: "text-ink" },
  clay: { bg: "bg-[#c9a48a]", fg: "text-ink" },
  sage: { bg: "bg-[#9fae98]", fg: "text-ink" },
  sand: { bg: "bg-paper-2", fg: "text-ink" },
  slate: { bg: "bg-[#3c4147]", fg: "text-paper" },
};

/**
 * Renders project media. Real images/video when provided; otherwise a designed,
 * clearly labelled placeholder at the correct aspect ratio so layouts stay honest.
 */
export function MediaFrame({
  media,
  aspect,
  className = "",
  priority = false,
  sizes = "100vw",
  hoverZoom = false,
}: {
  media: Media;
  aspect?: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  hoverZoom?: boolean;
}) {
  const ratio = aspect ?? media.aspect ?? "16/10";
  const zoom = hoverZoom ? "transition-transform duration-[1.2s] ease-[var(--ease-out-quart)] group-hover:scale-[1.03]" : "";

  if (media.kind === "image") {
    return (
      <div className={`relative overflow-hidden bg-paper-2 ${className}`} style={{ aspectRatio: ratio }}>
        {/* Next 16 deprecated `priority`; eager + high fetch priority is the recommended LCP hint. */}
        <Image
          src={media.src}
          alt={media.alt}
          fill
          sizes={sizes}
          {...(priority ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
          className={`object-cover ${zoom}`}
        />
      </div>
    );
  }

  if (media.kind === "video") {
    return (
      <div className={`relative overflow-hidden bg-ink ${className}`} style={{ aspectRatio: ratio }}>
        <InlineVideo src={media.src} poster={media.poster} label={media.alt} />
      </div>
    );
  }

  const t = tones[media.tone];
  return (
    <div
      role="img"
      aria-label={`Placeholder: ${media.label}`}
      className={`relative overflow-hidden ${t.bg} ${t.fg} ${className}`}
      style={{ aspectRatio: ratio }}
    >
      <div className={`absolute inset-0 ${zoom}`}>
        {/* Swiss grid lines give the placeholder structure without pretending to be imagery */}
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <span aria-hidden className="absolute left-4 top-4 font-mono text-[0.68rem] uppercase tracking-[0.12em] opacity-60 md:left-6 md:top-6">
          NNUTS / Media
        </span>
      </div>
      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 md:inset-x-6 md:bottom-6">
        <span className="text-sm font-medium tracking-[-0.01em] md:text-base">{media.label}</span>
        <PlaceholderTag>Media pending</PlaceholderTag>
      </div>
    </div>
  );
}
