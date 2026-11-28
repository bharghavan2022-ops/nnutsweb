import Link from "next/link";
import type { Project } from "@/content/projects";
import { Arrow } from "@/components/ui/Button";
import { MediaFrame } from "@/components/ui/MediaFrame";
import { PlaceholderTag } from "@/components/ui/Placeholder";

export function ProjectCard({
  project,
  aspect = "4/3",
  size = "md",
  priority = false,
}: {
  project: Project;
  aspect?: string;
  size?: "md" | "lg";
  priority?: boolean;
}) {
  const media = project.cover ?? project.hero;
  // Real media keeps its own proportions (covers carry the client name in a corner — never crop it).
  const frameAspect = media.kind === "placeholder" ? aspect : undefined;

  return (
    <Link href={`/work/${project.slug}`} className="group block">
      <MediaFrame
        media={media}
        aspect={frameAspect}
        hoverZoom
        priority={priority}
        sizes={size === "lg" ? "(min-width: 768px) 60vw, 100vw" : "(min-width: 768px) 40vw, 100vw"}
      />
      <div className="mt-5 flex items-start justify-between gap-6">
        <div>
          <p className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-muted">
            {project.industry} · {project.location}
            {project.placeholder && <PlaceholderTag />}
          </p>
          <h3 className={`mt-2 font-semibold tracking-[-0.03em] ${size === "lg" ? "text-h3" : "text-xl md:text-2xl"}`}>{project.title}</h3>
          <p className="mt-2 max-w-[48ch] text-muted">{project.summary}</p>
        </div>
        <span className="mt-1 flex size-10 shrink-0 items-center justify-center rounded-full border border-line transition-colors duration-300 group-hover:border-ink group-hover:bg-ink group-hover:text-paper">
          <Arrow />
        </span>
      </div>
    </Link>
  );
}
