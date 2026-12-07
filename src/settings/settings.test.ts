import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  checkSettings,
  defineSite,
  isBannedPhone,
  newSiteSettings,
  PROFILES,
  pageRoutes,
  pagesWithoutRoute,
  phoneDigest,
  profileData,
} from ".";

const base = { profile: "str", name: "Test Stays", url: "https://teststays.com" } as const;

describe("settings", () => {
  it("lays the site over its profile", () => {
    const s = defineSite(base);
    expect(s.kit).toMatch(/^\d+\.\d+\.\d+$/);
    expect(s.kit).toBe(JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")).version);
    expect(s.timeZone).toBe("America/New_York");
    expect(s.modules.booking).toBe("inquiry");
    expect(s.schemaType).toBe("LodgingBusiness");
    expect(s.facts).toBeUndefined();
  });

  it("gives a new STR site its facts file, and a live site without one passes as before", () => {
    expect((newSiteSettings({ ...base }) as { facts?: { file: string } }).facts?.file).toBe("src/content/facts.json");
    expect(checkSettings(base)).toEqual([]);
  });

  it("refuses an empty crawler list", () => {
    expect(checkSettings({ ...base, seo: { crawlers: [] } })).toContain('seo.crawlers must name at least one crawler (or be "kit")');
  });
  it("lets the site override a profile default", () => {
    const s = defineSite({ ...base, modules: { booking: "guesty" } });
    expect(s.modules.booking).toBe("guesty");
    expect(s.modules.areaPages).toBe(true);
  });
  it("knows the four profiles from the one table", () => {
    expect(PROFILES).toEqual(["client", "str", "community", "tool"]);
    expect(profileData("tool").intake).toBeNull();
  });
  it.each([
    [{ ...base, profile: "blog" }, "profile"],
    [{ ...base, url: "https://x.com/" }, "url"],
    [{ ...base, url: "http://x.com" }, "url"],
    [{ ...base, prices: "from-nightly" }, "no nightly price"],
    [{ ...base, otaLinks: true }, "Airbnb or Vrbo"],
    [{ ...base, pets: { allowedOn: ["airbnb", "booking"] } }, "Booking.com"],
    [{ ...base, modules: { guestEmails: { sendingApproved: true } } }, "approvedBy"],
    [{ ...base, profile: "tool", seo: { sitemap: true } }, "closed to every crawler"],
    [{ ...base, profile: "tool", inquiry: { enabled: true } }, "no inquiry form"],
  ])("refuses %j", (raw, words) => {
    expect(checkSettings(raw).join(" ")).toContain(words);
    expect(() => defineSite(raw as never)).toThrow();
  });
  it("applies a profile's rules only to that profile", () => {
    expect(checkSettings({ ...base, profile: "client", otaLinks: true })).toEqual([]);
  });
  it("client and community profiles carry no STR defaults", () => {
    const c = defineSite({ ...base, profile: "client" });
    expect(c.modules.booking).toBeUndefined();
    expect(c.schemaType).toBe("LocalBusiness");
    expect(defineSite({ ...base, profile: "community" }).pages).toContain("calendar");
  });
});

describe("banned phone numbers", () => {
  const made = "(555) 010-0142";
  const banned = [phoneDigest("5550100142")];
  it("matches a number however it is written, by digest only", () => {
    for (const written of [made, "+1 555 010 0142", "1-555-010-0142", "555.010.0142"]) expect(isBannedPhone(written, banned)).toBe(true);
    expect(isBannedPhone("(555) 010-0143", banned)).toBe(false);
  });
  it("is refused in a settings file, and a digest list holds no number", () => {
    expect(checkSettings({ ...base, phone: { number: made } }, banned).join(" ")).toContain("never appear");
    expect(checkSettings({ ...base, phone: { number: "(555) 010-0143" } }, banned)).toEqual([]);
    expect(banned[0]).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("page registry", () => {
  const client = (pages: string[]) => defineSite({ profile: "client", name: "X", url: "https://x.com", pages });
  it("lists listed pages that have a route, each route once, home left out", () => {
    expect(pageRoutes(client(["home", "services", "contact", "inquire", "gallery", "work"]))).toEqual([
      { path: "/services", label: "Services" },
      { path: "/inquire", label: "Contact" },
      { path: "/work", label: "Work" },
    ]);
  });
  it("hides a route whose module is off", () => {
    const str = (areaPages: boolean) => defineSite({ ...base, modules: { areaPages } });
    expect(pageRoutes(str(true)).map((r) => r.path)).toContain("/areas");
    expect(pageRoutes(str(false)).map((r) => r.path)).not.toContain("/areas");
  });
  it("names a page with no route instead of skipping it", () => {
    expect(pagesWithoutRoute("client", ["home", "menu", "fees-faq", "never-heard-of-it"])).toEqual([
      "Menu",
      "Fees & FAQ",
      "never-heard-of-it",
    ]);
  });
  it("every route a page points at has a label", () => {
    for (const p of PROFILES) {
      const { pages, routes } = profileData(p);
      for (const [slug, page] of Object.entries(pages))
        if (page.route && page.route !== "/") expect(routes[page.route], `${p}/${slug}`).toBeDefined();
    }
  });
});
