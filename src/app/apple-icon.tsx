import { ImageResponse } from "next/og";
import { MARK_PATH, MARK_VIEWBOX } from "@/components/layout/mark";

/** Home-screen icon for iOS (and anywhere apple-touch-icon is used). Generated at build time. */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#121211" }}>
        <svg width={136} height={51} viewBox={MARK_VIEWBOX}>
          <path d={MARK_PATH} fill="#f3f0e8" />
        </svg>
      </div>
    ),
    size,
  );
}
