import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Khutba — Plan a Year of Khutbahs That Hold Together";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #00666d 0%, #004d52 100%)",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", gap: "6px", marginBottom: "32px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "6px", background: "#004d52" }} />
            <div style={{ width: "40px", height: "40px", borderRadius: "6px", background: "#3a9ea3" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div style={{ width: "40px", height: "40px", borderRadius: "6px", background: "#3a9ea3" }} />
            <div style={{ width: "40px", height: "40px", borderRadius: "6px", background: "#c89b3c" }} />
          </div>
        </div>
        <div style={{ fontSize: "64px", fontWeight: 800, color: "white", marginBottom: "16px" }}>
          Khutba
        </div>
        <div style={{ fontSize: "24px", color: "rgba(255,255,255,0.8)", maxWidth: "600px", textAlign: "center" }}>
          Plan a Year of Khutbahs That Hold Together
        </div>
      </div>
    ),
    { ...size }
  );
}
