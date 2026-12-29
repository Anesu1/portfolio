import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Office from "../../components/office/office";
import "./office.css";

// Nothing private is in this page. The figures arrive from the API after signing in.
export const metadata: Metadata = { title: { absolute: "Investment Office" }, description: null, openGraph: null, twitter: null, robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0c1a2e" };

export default function OfficeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <noscript>This page needs JavaScript.</noscript>
      <Office />
      {children}
    </>
  );
}
