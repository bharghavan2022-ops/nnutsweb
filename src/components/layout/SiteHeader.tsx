"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { site } from "@/content/site";
import { buttonClasses, Arrow } from "@/components/ui/Button";
import { Logo } from "./Logo";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header
      className={`sticky top-0 z-50 print:hidden transition-[background-color,border-color] duration-300 ${
        scrolled || open ? "border-b border-line bg-paper" : "border-b border-transparent bg-paper/0"
      }`}
    >
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <div className="container-x flex h-16 items-center justify-between md:h-20">
        <Link href="/" className="relative z-10">
          <Logo />
          <span className="sr-only"> — home</span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-9">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className={`link-underline text-[0.95rem] tracking-[-0.01em] ${isActive(item.href) ? "text-ink" : "text-ink/70 hover:text-ink"}`}
                  style={isActive(item.href) ? { backgroundSize: "100% 1px" } : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          {/* Shown from 360px up (fits on one line); on the narrowest phones the menu carries both CTAs. */}
          <Link href="/contact" className={buttonClasses("primary", "md", "whitespace-nowrap max-[359px]:hidden")}>
            Let&rsquo;s Talk <Arrow />
          </Link>
          <button
            type="button"
            className="relative z-10 -mr-2 flex size-11 items-center justify-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="relative block h-3 w-6">
              <span className={`absolute left-0 block h-[1.5px] w-6 bg-ink transition-transform duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 block h-[1.5px] w-6 bg-ink transition-transform duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`} />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile navigation: full-screen, large type, CTA anchored at the bottom */}
      <div
        id="mobile-nav"
        hidden={!open}
        className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col justify-between overflow-y-auto bg-paper pb-8 md:top-20 lg:hidden"
      >
        <nav aria-label="Mobile" className="container-x pt-6">
          <ul className="divide-y divide-line border-y border-line">
            {site.nav.map((item, i) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="flex items-baseline justify-between py-5 text-[2.1rem] font-semibold tracking-[-0.035em]"
                >
                  {item.label}
                  <span className="text-xs font-medium text-muted tabular-nums">0{i + 1}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="container-x mt-10 grid gap-3">
          <Link href="/contact?type=growth" className={buttonClasses("primary", "lg", "w-full justify-between")}>
            Discuss growth <Arrow />
          </Link>
          <Link href="/contact?type=creative" className={buttonClasses("secondary", "lg", "w-full justify-between")}>
            Start a creative project <Arrow />
          </Link>
        </div>
      </div>
    </header>
  );
}
