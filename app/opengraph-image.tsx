import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const runtime = "nodejs";
export const alt = "Eset Hotel — Luxury Stays in Addis Ababa";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function Image() {
  const imagePath = join(process.cwd(), "public", "images", "hero-background.png");
  const imageBuffer = await readFile(imagePath);
  const bgDataUrl = `data:image/png;base64,${imageBuffer.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundColor: "#1E1A16",
          fontFamily: "sans-serif",
        }}
      >
        {/* Background Hotel Photo */}
        <img
          src={bgDataUrl}
          alt=""
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />

        {/* Warm Dark Gradient Overlay */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(125deg, rgba(24, 19, 15, 0.90) 0%, rgba(24, 19, 15, 0.68) 55%, rgba(24, 19, 15, 0.42) 100%)",
            display: "flex",
          }}
        />

        {/* Subtle Inner Gold Frame */}
        <div
          style={{
            position: "absolute",
            top: 28,
            left: 28,
            right: 28,
            bottom: 28,
            border: "1px solid rgba(177, 132, 62, 0.45)",
            borderRadius: 16,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "52px 60px",
          }}
        >
          {/* Top Eyebrow */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div
              style={{
                width: 36,
                height: 2,
                backgroundColor: "#B1843E",
              }}
            />
            <span
              style={{
                color: "#D9B372",
                fontSize: 18,
                fontWeight: 600,
                letterSpacing: "0.24em",
                textTransform: "uppercase",
              }}
            >
              Addis Ababa · Ethiopia
            </span>
          </div>

          {/* Center Brand & Headline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 18,
              maxWidth: 780,
            }}
          >
            <div
              style={{
                fontSize: 76,
                fontWeight: 700,
                color: "#FFFFFF",
                letterSpacing: "-0.02em",
                lineHeight: 1.05,
              }}
            >
              Eset Hotel
            </div>
            <div
              style={{
                fontSize: 30,
                fontWeight: 400,
                color: "#F8F4EE",
                lineHeight: 1.35,
                opacity: 0.92,
              }}
            >
              Modern luxury meets Ethiopian hospitality. Book direct for the best
              rates in the heart of Addis Ababa.
            </div>
          </div>

          {/* Bottom Amenities & CTA Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(248, 244, 238, 0.18)",
              paddingTop: 24,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 24,
                color: "#E8DFD3",
                fontSize: 18,
              }}
            >
              <span>Luxury Suites</span>
              <span style={{ color: "#B1843E" }}>•</span>
              <span>Fine Dining</span>
              <span style={{ color: "#B1843E" }}>•</span>
              <span>Spa &amp; Wellness</span>
            </div>

            <div
              style={{
                backgroundColor: "#B1843E",
                color: "#FFFFFF",
                fontSize: 18,
                fontWeight: 600,
                padding: "10px 24px",
                borderRadius: 999,
              }}
            >
              esethotel.com
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
