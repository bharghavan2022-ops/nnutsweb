"use client";

import { useEffect } from "react";

/**
 * One observer for every <Reveal> on the page (instead of one client component each).
 * - Elements already on screen are left alone (no flash of hidden content).
 * - Elements below the fold are hidden, then faded in when they scroll into view.
 * - New elements (client-side navigation) are picked up with a MutationObserver.
 * - prefers-reduced-motion: does nothing; content stays visible.
 */
export function RevealObserver() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.reveal = "shown";
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    const prepare = (el: HTMLElement) => {
      const state = el.dataset.reveal;
      if (state === "shown" || state === "skip") return; // finished
      if (state === "pending") {
        // Hidden by an earlier run (e.g. React re-running this effect): keep watching it.
        io.observe(el);
        return;
      }
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) {
        el.dataset.reveal = "skip";
        return;
      }
      el.dataset.reveal = "pending";
      io.observe(el);
    };

    const scan = (root: ParentNode) =>
      root.querySelectorAll<HTMLElement>("[data-reveal-on-scroll]").forEach(prepare);

    scan(document);

    const mo = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((n) => {
          if (!(n instanceof HTMLElement)) return;
          if (n.matches("[data-reveal-on-scroll]")) prepare(n);
          scan(n);
        });
      }
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      // Never leave content hidden if this observer goes away before it's revealed.
      document.querySelectorAll<HTMLElement>('[data-reveal="pending"]').forEach((el) => (el.dataset.reveal = "shown"));
    };
  }, []);

  return null;
}
