import type { ReactNode } from "react";
import "../app/globals.css";
import { Footer, Header } from "./chrome";

/** Everything around a public page. The private office doesn't use it. */
export default function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
