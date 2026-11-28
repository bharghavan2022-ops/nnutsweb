import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchPublicProfile } from "@/lib/audit/provider";

const configure = () => {
  vi.stubEnv("META_GRAPH_ACCESS_TOKEN", "test-token");
  vi.stubEnv("META_IG_BUSINESS_ACCOUNT_ID", "1789");
};

const mockFetch = (body: unknown, status = 200) => {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("fetchPublicProfile (Meta Business Discovery)", () => {
  it("is unavailable without credentials and makes no request", async () => {
    const fn = mockFetch({});
    expect(await fetchPublicProfile("brand")).toEqual({ kind: "unavailable" });
    expect(fn).not.toHaveBeenCalled();
  });

  it("requests business_discovery with the token in a header, not the URL", async () => {
    configure();
    const fn = mockFetch({ business_discovery: { username: "brand", media: { data: [] } } });
    await fetchPublicProfile("brand");
    const [url, init] = fn.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toContain("/1789?");
    expect(decodeURIComponent(String(url))).toContain("business_discovery.username(brand)");
    expect(String(url)).not.toContain("test-token");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-token");
  });

  it("maps a profile and flattens media", async () => {
    configure();
    mockFetch({
      business_discovery: {
        username: "brand",
        followers_count: 1200,
        media: { data: [{ timestamp: "2026-11-01T00:00:00Z", like_count: 10, comments_count: 2 }] },
      },
    });
    const r = await fetchPublicProfile("brand");
    expect(r.kind).toBe("ok");
    if (r.kind === "ok") {
      expect(r.profile.followers_count).toBe(1200);
      expect(r.profile.media).toHaveLength(1);
    }
  });

  it("treats not-found / non-professional accounts as ineligible", async () => {
    configure();
    mockFetch({ error: { code: 110, error_subcode: 2207013, message: "not found" } }, 400);
    expect(await fetchPublicProfile("someone")).toEqual({ kind: "not_found_or_ineligible" });
  });

  it("falls back to manual review when rate limited", async () => {
    configure();
    mockFetch({ error: { code: 4, message: "Application request limit reached" } }, 400);
    expect(await fetchPublicProfile("brand")).toEqual({ kind: "unavailable" });
  });

  it("reports network failures as errors instead of throwing", async () => {
    configure();
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("ECONNRESET"); }));
    expect(await fetchPublicProfile("brand")).toEqual({ kind: "error", message: "ECONNRESET" });
  });
});
