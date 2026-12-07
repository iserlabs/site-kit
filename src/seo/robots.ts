import type { SiteSettings } from "../settings";
import { KIT_AI_CRAWLERS } from "./crawlers";

/** The same shape as Next's MetadataRoute.Robots, so a site's robots.ts can return it directly. */
export type RobotsRule = { userAgent: string | string[]; allow?: string | string[]; disallow?: string | string[] };
export type Robots = { rules: RobotsRule[]; sitemap?: string; host?: string };

export type RobotsExtras = {
  /** Paths only known at build time (from the site's content), added to settings.seo.disallow. */
  disallow?: string[];
  /** Paths only known at build time, closed to AI crawlers only. */
  aiDisallow?: string[];
  /** Env to read; defaults to process.env. Tests pass their own. */
  env?: Record<string, string | undefined>;
};

/** The one launch switch: a site that names `seo.indexableEnv` stays closed to every crawler until that env var is "1". */
export function isIndexable(site: SiteSettings, env: Record<string, string | undefined> = process.env): boolean {
  const name = site.seo.indexableEnv;
  return !name || env[name] === "1";
}

/**
 * Builds a site's robots file from its settings. Replaces the robots.ts every site wrote by
 * hand. With the site's own crawler list pinned in sitekit.json the output is identical to
 * the hand-written file it replaces.
 */
export function buildRobots(site: SiteSettings, extras: RobotsExtras = {}): Robots {
  const seo = site.seo;
  const env = extras.env ?? process.env;
  const agents = seo.crawlers === "kit" ? [...KIT_AI_CRAWLERS] : seo.crawlers;

  if (!isIndexable(site, env)) {
    return {
      rules: [
        { userAgent: "*", disallow: "/" },
        { userAgent: agents, disallow: "/" },
      ],
    };
  }

  const disallow = [...seo.disallow, ...(extras.disallow ?? [])];
  const aiDisallow = [...disallow, ...seo.aiDisallow, ...(extras.aiDisallow ?? [])];
  const star: RobotsRule = disallow.length ? { userAgent: "*", allow: "/", disallow } : { userAgent: "*", allow: "/" };
  const ai = (userAgent: string | string[]): RobotsRule =>
    aiDisallow.length ? { userAgent, allow: "/", disallow: aiDisallow } : { userAgent, allow: "/" };

  const rules = seo.crawlerGrouping === "each" ? [star, ...agents.map((a) => ai(a))] : [star, ai(agents)];
  const out: Robots = { rules };
  if (seo.sitemap) out.sitemap = `${site.url}/sitemap.xml`;
  if (seo.host) out.host = site.url;
  return out;
}
