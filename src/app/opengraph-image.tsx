import { ImageResponse } from "next/og";

export const alt = "The Full Record";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#f3f4f1", color: "#111", fontSize: 96, fontWeight: 700, fontFamily: "serif" }}>
        The Full Record
      </div>
    ),
    size,
  );
}
