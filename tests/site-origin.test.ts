import { afterEach, describe, expect, it, vi } from "vitest";
import { siteOrigin } from "@/content/site";

afterEach(() => vi.unstubAllEnvs());

describe("siteOrigin", () => {
  it("prefers an explicit NEXT_PUBLIC_SITE_URL (trailing slash trimmed)", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.nnutsmedia.com/");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "nnutsweb.vercel.app");
    expect(siteOrigin()).toBe("https://www.nnutsmedia.com");
  });

  it("falls back to Vercel's production domain, never localhost, on Vercel", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "nnutsweb.vercel.app");
    expect(siteOrigin()).toBe("https://nnutsweb.vercel.app");
  });

  it("uses localhost only for local development", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    vi.stubEnv("NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(siteOrigin()).toBe("http://localhost:3000");
  });
});
