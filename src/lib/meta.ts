import type { Metadata } from "next";
import { profile } from "../content/profile";

// A page's openGraph object replaces the layout's instead of merging with it, so build it whole.
export const openGraph = (url: string, type: "website" | "article" | "profile" = "website"): Metadata["openGraph"] => ({
  type,
  url,
  siteName: profile.name,
  locale: "en_GB",
});
