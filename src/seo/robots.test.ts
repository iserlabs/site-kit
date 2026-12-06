import { describe, expect, it } from "vitest";
import { defineSite } from "../settings";
import { KIT_AI_CRAWLERS } from "./crawlers";
import { buildRobots } from "./robots";

const site = (seo: object) => defineSite({ profile: "client", name: "X", url: "https://x.com", seo } as never);

describe("robots", () => {
  it("kit default: catch-all plus every AI crawler by name, sitemap", () => {
    const r = buildRobots(site({}), { env: {} });
    expect(r.rules).toEqual([
      { userAgent: "*", allow: "/" },
      { userAgent: [...KIT_AI_CRAWLERS], allow: "/" },
    ]);
    expect(r.sitemap).toBe("https://x.com/sitemap.xml");
    expect(r.host).toBeUndefined();
  });
  it("never names Googlebot or Bingbot (they would skip the catch-all)", () => {
    expect(KIT_AI_CRAWLERS.join(" ")).not.toMatch(/Googlebot|bingbot/i);
  });
  it("Columbus shape: one group per crawler, AI-only closed paths", () => {
    const r = buildRobots(site({ crawlers: ["GPTBot", "ClaudeBot"], crawlerGrouping: "each", disallow: ["/owner/"] }), {
      aiDisallow: ["/guides/52"],
      env: {},
    });
    expect(r.rules).toEqual([
      { userAgent: "*", allow: "/", disallow: ["/owner/"] },
      { userAgent: "GPTBot", allow: "/", disallow: ["/owner/", "/guides/52"] },
      { userAgent: "ClaudeBot", allow: "/", disallow: ["/owner/", "/guides/52"] },
    ]);
  });
  it("stays closed until the indexable switch is 1 (previews never indexed)", () => {
    const s = site({ crawlers: ["GPTBot"], indexableEnv: "SITE_INDEXABLE" });
    expect(buildRobots(s, { env: {} })).toEqual({
      rules: [
        { userAgent: "*", disallow: "/" },
        { userAgent: ["GPTBot"], disallow: "/" },
      ],
    });
    expect(buildRobots(s, { env: { SITE_INDEXABLE: "1" } }).sitemap).toBe("https://x.com/sitemap.xml");
  });
  it("host line when asked", () => {
    expect(buildRobots(site({ host: true }), { env: {} }).host).toBe("https://x.com");
  });
});
