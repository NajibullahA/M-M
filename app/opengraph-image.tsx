import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";
import { de } from "@/messages/de";

export const alt = de.metadata.description;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: "#fff7e6",
        color: "#221e1b",
        display: "flex",
        height: "100%",
        justifyContent: "space-between",
        padding: "72px 84px",
        width: "100%",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", width: "720px" }}>
        <div
          style={{
            color: "#c63a20",
            display: "flex",
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: 4,
            textTransform: "uppercase",
          }}
        >
          {siteConfig.address.city} · {siteConfig.address.district}
        </div>
        <div
          style={{
            fontSize: 96,
            fontWeight: 900,
            letterSpacing: -5,
            lineHeight: 0.92,
            marginTop: 28,
          }}
        >
          {siteConfig.name}
        </div>
        <div style={{ fontSize: 30, lineHeight: 1.35, marginTop: 28 }}>
          {de.home.hero.title}
        </div>
      </div>
      <div
        style={{
          alignItems: "center",
          background: "#c63a20",
          borderRadius: 56,
          boxShadow: "18px 18px 0 #f6c453",
          color: "white",
          display: "flex",
          fontSize: 62,
          fontWeight: 900,
          height: 250,
          justifyContent: "center",
          transform: "rotate(-4deg)",
          width: 250,
        }}
      >
        {siteConfig.name.split(" ")[0]}
      </div>
    </div>,
    size,
  );
}
