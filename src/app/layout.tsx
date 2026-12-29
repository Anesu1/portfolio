import type { Metadata, Viewport } from "next";
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from "next/font/google";
import type { ReactNode } from "react";
import { profile } from "../content/profile";
import { openGraph } from "../lib/meta";
import { SITE_ORIGIN } from "../lib/site";

const body = Sofia_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Sofia_Sans_Extra_Condensed({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: "Anesu Ndoro | Full-stack software engineer in Zimbabwe", template: "%s | Anesu Ndoro" },
  description: profile.description,
  openGraph: openGraph("/"),
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0D1216" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`}>
      <body>{children}</body>
    </html>
  );
}
