import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

/* ─────────────────────────────────────────────────────────────────────────
   Font roles — swap these per project.
   - fontSans:    body text (font-sans / font-body)
   - fontDisplay: headings & display copy (font-display / font-heading)
   - fontMono:    eyebrows, labels, data (font-mono)
   ───────────────────────────────────────────────────────────────────────── */
const fontSans = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-sans",
  display: "swap",
});

const fontDisplay = localFont({
  src: "./fonts/funnel-display-latin.woff2",
  weight: "300 800",
  variable: "--font-display",
  display: "swap",
});

const fontMono = localFont({
  src: "./fonts/jetbrains-mono-latin.woff2",
  weight: "100 800",
  variable: "--font-mono",
  display: "swap",
});

const rawAppUrl = process.env.NEXT_PUBLIC_APP_URL;
const isLocalUrl =
  !rawAppUrl ||
  rawAppUrl.includes("localhost") ||
  rawAppUrl.includes("127.0.0.1");

const baseUrl = !isLocalUrl
  ? rawAppUrl
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://esethotel.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "Eset Hotel | Luxury Stays in Addis Ababa",
    template: "%s | Eset Hotel",
  },
  description:
    "Experience luxury and Ethiopian hospitality at Eset Hotel. Modern rooms, world-class amenities, and breathtaking views in the heart of Addis Ababa. Book your stay today.",
  keywords: [
    "Eset Hotel",
    "Addis Ababa hotel",
    "luxury hotel Ethiopia",
    "boutique hotel",
    "hotel booking",
  ],
  openGraph: {
    title: "Eset Hotel — Luxury Stays in Addis Ababa",
    description:
      "Modern luxury meets Ethiopian warmth. Book direct for the best rates.",
    url: "/",
    type: "website",
    locale: "en_US",
    siteName: "Eset Hotel",
  },
  twitter: {
    card: "summary_large_image",
    title: "Eset Hotel — Luxury Stays in Addis Ababa",
    description:
      "Modern luxury meets Ethiopian warmth. Book direct for the best rates.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fontSans.variable} ${fontDisplay.variable} ${fontMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
