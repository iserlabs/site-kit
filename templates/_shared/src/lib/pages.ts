import { pageRoutes } from "@iserlabs/site-kit/settings";
import { dynamicPaths } from "./dynamic-paths";
import { site } from "./site";

/** Every public path: home, the pages the site lists (routes come from the profile's page registry), and generated ones (homes, areas). */
export function sitemapPaths(): string[] {
  return ["/", ...pageRoutes(site).map((r) => r.path), ...dynamicPaths()];
}
