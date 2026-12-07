import { buildRobots } from "@iserlabs/site-kit/robots";
import { pageRoutes } from "@iserlabs/site-kit/settings";
import { describe, expect, it } from "vitest";
import { sitemapPaths } from "@/lib/pages";
import { indexable, site, telHref } from "@/lib/site";

describe("robots", () => {
  const launch = site.seo.indexableEnv ? { [site.seo.indexableEnv]: "1" } : {};

  it("is built from the settings and opens at launch", () => {
    const open = buildRobots(site, { env: launch });
    expect(open.rules[0]).toMatchObject({ userAgent: "*", allow: "/" });
    expect(open.sitemap).toBe(`${site.url}/sitemap.xml`);
  });

  it("keeps every crawler out until the launch switch is set", () => {
    if (!site.seo.indexableEnv) return;
    const closed = buildRobots(site, { env: {} });
    expect(closed.rules[0]).toEqual({ userAgent: "*", disallow: "/" });
    expect(indexable({})).toBe(false);
    expect(indexable(launch)).toBe(true);
  });
});

describe("pages", () => {
  it("lists home first and only pages that have a route", () => {
    const paths = sitemapPaths();
    expect(paths[0]).toBe("/");
    expect(new Set(paths).size).toBe(paths.length);
    for (const r of pageRoutes(site)) expect(paths).toContain(r.path);
  });
});

describe("phone", () => {
  it("makes a tap-to-call link from digits only", () => {
    expect(telHref("(555) 010-0199")).toBe("tel:5550100199");
    expect(telHref("+1 555 010 0199")).toBe("tel:+15550100199");
  });
});
