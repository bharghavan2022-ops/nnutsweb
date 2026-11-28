"use client";

import { useEffect, useState } from "react";
import { WORK_CATEGORIES, type Project, type WorkCategory } from "@/content/projects";
import { ProjectCard } from "./ProjectCard";

const isCategory = (v: string | null): v is WorkCategory => WORK_CATEGORIES.includes(v as WorkCategory);
const toSlug = (c: string) => c.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-");
const fromSlug = (s: string | null) => WORK_CATEGORIES.find((c) => toSlug(c) === s) ?? null;

/** Editorial project grid with category filters. The filter is mirrored in ?category= so it's shareable. */
export function WorkIndex({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState<WorkCategory | null>(null);

  useEffect(() => {
    const initial = fromSlug(new URLSearchParams(window.location.search).get("category"));
    if (isCategory(initial)) setActive(initial);
  }, []);

  const select = (c: WorkCategory | null) => {
    setActive(c);
    const url = new URL(window.location.href);
    if (c) url.searchParams.set("category", toSlug(c));
    else url.searchParams.delete("category");
    window.history.replaceState(null, "", url);
  };

  const list = active ? projects.filter((p) => p.categories.includes(active)) : projects;
  const counts = Object.fromEntries(WORK_CATEGORIES.map((c) => [c, projects.filter((p) => p.categories.includes(c)).length]));

  return (
    <>
      <div role="group" aria-label="Filter projects by category" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none]">
        {[null, ...WORK_CATEGORIES].map((c) => {
          const selected = active === c;
          const n = c ? counts[c] : projects.length;
          return (
            <button
              key={c ?? "all"}
              type="button"
              aria-pressed={selected}
              disabled={n === 0}
              onClick={() => select(c)}
              className={`flex h-11 shrink-0 items-center gap-2 rounded-full border px-5 text-[0.95rem] transition-colors duration-300 disabled:opacity-40 ${
                selected ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"
              }`}
            >
              {c ?? "All work"}
              <span className={`text-xs tabular-nums ${selected ? "text-paper/60" : "text-muted"}`}>{n}</span>
            </button>
          );
        })}
      </div>

      <p aria-live="polite" className="sr-only">
        {list.length} {list.length === 1 ? "project" : "projects"} shown
      </p>

      {list.length === 0 ? (
        <p className="py-24 text-lead text-muted">No projects in this category yet.</p>
      ) : (
        <ul className="mt-12 grid-12 gap-y-16 md:mt-16 md:gap-y-24">
          {list.map((p, i) => {
            // Alternating wide / narrow rhythm keeps the grid editorial rather than uniform.
            const pattern = i % 4;
            const cls = ["col-span-12 md:col-span-7", "col-span-12 md:col-span-5 md:pt-24", "col-span-12 md:col-span-5", "col-span-12 md:col-span-7 md:pt-24"][pattern];
            return (
              <li key={p.slug} className={cls}>
                <ProjectCard project={p} aspect={pattern === 0 || pattern === 3 ? "4/3" : "4/5"} size={pattern === 0 || pattern === 3 ? "lg" : "md"} priority={i < 2} />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
