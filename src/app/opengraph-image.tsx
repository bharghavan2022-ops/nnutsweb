import { ImageResponse } from "next/og";
import { site } from "@/content/site";

export const alt = `${site.name} — For brands that don't like being ignored.`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#121211", color: "#f3f0e8", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 34, fontWeight: 700, letterSpacing: -1.5 }}>
          NNUTS
          <div style={{ width: 14, height: 14, borderRadius: 7, background: "#ff4a1c" }} />
          <span style={{ fontWeight: 400 }}>Media</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 96, fontWeight: 700, lineHeight: 0.98, letterSpacing: -4 }}>
          <span>For brands that don&rsquo;t</span>
          <span>
            like being&nbsp;<span style={{ color: "#ff4a1c" }}>ignored.</span>
          </span>
        </div>
        <div style={{ display: "flex", gap: 28, fontSize: 24, color: "#a19d92" }}>
          <span>Branding. Content. Creative.</span>
          <span>/</span>
          <span>Chennai</span>
        </div>
      </div>
    ),
    size,
  );
}
