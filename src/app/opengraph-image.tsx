import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name} — AI tools for images, writing and work`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 70, background: "linear-gradient(120deg, #101127, #30235b)", color: "#fafafa" }}>
      <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>{site.name}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 74, fontWeight: 700, letterSpacing: -3 }}>Create. Write. Get to work.</div>
        <div style={{ display: "flex", fontSize: 28, color: "#d3c9f5" }}>Images · Headshots · Marketing · Resumes · Policy drafts</div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#c7c9e5" }}><span>Eight AI tools. One credit balance.</span><span>yanceva.com</span></div>
    </div>,
    size,
  );
}
