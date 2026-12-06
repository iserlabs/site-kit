import type { MetadataRoute } from "next";
import { sitemapPaths } from "@/lib/pages";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapPaths().map((path) => ({ url: `${site.url}${path === "/" ? "" : path}` }));
}
