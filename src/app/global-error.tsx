"use client";

import { useEffect } from "react";

/**
 * Last-resort boundary for errors in the root layout. It replaces the whole document and
 * doesn't get global CSS, so it's styled inline to stay on-brand.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f3f0e8", color: "#121211", fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>
        <title>Something went wrong — NNUTS Media</title>
        <main style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", justifyContent: "center", padding: "2rem clamp(1.25rem, 5vw, 4rem)", maxWidth: 900 }}>
          <p style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase", color: "#64615a" }}>NNUTS Media</p>
          <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.5rem)", lineHeight: 0.98, letterSpacing: "-0.04em", margin: "1.5rem 0 0" }}>
            Something went wrong.
          </h1>
          <p style={{ fontSize: "1.2rem", lineHeight: 1.5, color: "#64615a", maxWidth: "46ch", marginTop: "1.5rem" }}>
            The page couldn&rsquo;t load. Please try again in a moment.
          </p>
          <div style={{ display: "flex", gap: 12, marginTop: "2.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => retry()}
              style={{ height: 56, padding: "0 28px", borderRadius: 999, border: 0, background: "#121211", color: "#f3f0e8", fontSize: 16, cursor: "pointer" }}
            >
              Try again
            </button>
            {/* Full reload on purpose: the root layout itself failed. */}
            <a href="/" style={{ height: 56, padding: "0 28px", borderRadius: 999, border: "1px solid rgb(18 18 17 / 0.25)", color: "#121211", fontSize: 16, display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
              Back to home
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
