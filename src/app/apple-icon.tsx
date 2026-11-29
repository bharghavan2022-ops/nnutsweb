import { ImageResponse } from "next/og";

/** Home-screen icon for iOS (and anywhere apple-touch-icon is used). Generated at build time. */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#121211", position: "relative" }}>
        <span style={{ color: "#f3f0e8", fontSize: 112, fontWeight: 700, letterSpacing: -6, lineHeight: 1 }}>N</span>
        <div style={{ position: "absolute", right: 34, bottom: 40, width: 18, height: 18, borderRadius: 9, background: "#ff4a1c" }} />
      </div>
    ),
    size,
  );
}
