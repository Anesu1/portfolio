import type { MetadataRoute } from "next";
import { studies } from "../content/work";
import { SITE_ORIGIN } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/work", "/hire", "/invitations", ...studies.map((w) => `/work/${w.slug}`)].map((path) => ({ url: SITE_ORIGIN + path }));
}
