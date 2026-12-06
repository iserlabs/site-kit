import { dynamicPaths, ROUTES } from "./routes";
import { site } from "./site";

/** The pages from sitekit.json that this template has a route for, in the site's order. Home is always first. */
export function pageRoutes() {
  const seen = new Set<string>();
  const out: { path: string; label: string }[] = [];
  for (const slug of site.pages) {
    const route = ROUTES.find((r) => r.aliases.includes(slug));
    if (!route || seen.has(route.path)) continue;
    seen.add(route.path);
    out.push({ path: route.path, label: route.label });
  }
  return out;
}

/** Every public path: home, the listed pages, and generated ones (homes, areas). The sitemap and llms.txt read this. */
export function sitemapPaths(): string[] {
  return ["/", ...pageRoutes().map((r) => r.path), ...dynamicPaths()];
}
