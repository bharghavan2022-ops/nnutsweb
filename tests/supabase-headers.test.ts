import { describe, expect, it } from "vitest";
import { supabaseHeaders } from "@/lib/leads/store/supabase";

describe("supabaseHeaders", () => {
  it("sends new sb_secret keys on apikey only (Supabase rejects them as Bearer JWTs)", () => {
    const h = supabaseHeaders("sb_secret_example");
    expect(h.apikey).toBe("sb_secret_example");
    expect(h).not.toHaveProperty("Authorization");
  });

  it("keeps the Bearer header for legacy service_role JWTs", () => {
    const h = supabaseHeaders("eyJhbGciOiJIUzI1NiJ9.e30.sig");
    expect(h.Authorization).toBe("Bearer eyJhbGciOiJIUzI1NiJ9.e30.sig");
  });
});
