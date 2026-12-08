import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The listing launch service's rows and extras, each dialed in by Jake (10 rulings per item).
const root = join(__dirname, "..", "..");
const extras = JSON.parse(readFileSync(join(root, "src", "listing", "extras.json"), "utf8"));
const template = JSON.parse(readFileSync(join(root, "templates", "listing", "listing.json"), "utf8"));

describe("listing extras catalog", () => {
  it("carries the shared pop-up rules", () => {
    expect(extras.popup.length).toBeGreaterThanOrEqual(4);
  });
  it("gives every item a unique id, a switch, a full example page and exactly 10 rulings", () => {
    const ids = new Set<string>();
    for (const it of extras.items) {
      expect(it.id, it.row).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(ids.has(it.id), `duplicate id ${it.id}`).toBe(false);
      ids.add(it.id);
      expect(it.switch).toBe(`extras.${it.id}`);
      expect(it.fullExample).toBe(`/listings/extras/${it.id}/`);
      expect(it.rules, `${it.row} has ${it.rules.length} rulings`).toHaveLength(10);
      expect(it.decided).toMatch(/^Jake 2026-\d{1,2}-\d{1,2}$/);
    }
  });
  it("is generated from the rulings record, never hand-edited", () => {
    expect(extras._about).toMatch(/Generated from docs\/listing-extras-rulings\.md/);
  });
  it("has a switch in the listing template for every item", () => {
    for (const it of extras.items) expect(template.extras, it.id).toHaveProperty(it.id);
  });
});

// The new offer (Jake 2026-12-07): 3 core tiers, 3 add-on packages and 3 monthly services, each Bronze, Silver, Gold.
// It supersedes the Essentials, Signature and Estate packages above.
const offer = JSON.parse(readFileSync(join(root, "src", "listing", "offer.json"), "utf8"));
const offerDoc = readFileSync(join(root, "docs", "listing-offer-rulings.md"), "utf8");
const TIERS = ["Bronze", "Silver", "Gold"];

describe("listing offer", () => {
  it("is generated from the offer rulings record, never hand-edited", () => {
    expect(offer._about).toMatch(/Generated from docs\/listing-offer-rulings\.md/);
    expect(offer.decided).toBe("Jake 2026-12-07");
  });
  it("prices the three core tiers as Jake ruled", () => {
    expect(offer.core.map((c: { tier: string }) => c.tier)).toEqual(TIERS);
    expect(offer.core.map((c: { name: string }) => c.name)).toEqual(["The listing site", "The full launch", "The estate launch"]);
    expect(offer.core.map((c: { price: number }) => c.price)).toEqual([1500, 2500, 4500]);
    for (const c of offer.core) {
      expect(c.rules, c.id).toHaveLength(10);
      expect(c.source, c.id).toMatch(/^Core /);
    }
  });
  it("has three add-on packages and three monthly services, each at Bronze, Silver, Gold with 10 rulings", () => {
    const ids = [...offer.addons, ...offer.monthly].map((o: { id: string }) => o.id);
    expect(ids).toEqual(["win-the-listing", "turnkey-launch", "get-it-seen", "listing-care", "your-name-kept-in-front", "project-updates"]);
    for (const o of [...offer.addons, ...offer.monthly]) {
      expect(
        o.tiers.map((t: { tier: string }) => t.tier),
        o.id,
      ).toEqual(TIERS);
      expect(o.rules, o.id).toHaveLength(10);
      for (const t of o.tiers) expect(t.source, `${o.id} ${t.tier}`).not.toBe("");
      for (const t of o.terms) expect(t.source, `${o.id}: ${t.rule}`).not.toBe("");
    }
    const monthly = (id: string) => offer.monthly.find((o: { id: string }) => o.id === id).tiers.map((t: { price: number }) => t.price);
    expect(monthly("listing-care")).toEqual([150, 400, 900]);
    expect(monthly("your-name-kept-in-front")).toEqual([300, 900, 1800]);
    expect(monthly("project-updates")).toEqual([300, 750, 1500]);
  });
  it("carries the standing rules", () => {
    const standing = offer.standing.map((s: { rule: string }) => s.rule).join("\n");
    expect(standing).toMatch(/never mentions AI/);
    expect(standing).toMatch(/Teams of AI agents do the monthly work and Jake approves/);
    expect(standing).toMatch(/Most chosen/);
    expect(standing).toMatch(/3-month minimum/);
    expect(standing).toMatch(/written outward exception/);
    expect(standing).toMatch(/Private offers .* never appear/);
  });
  it("keeps the record free of em dashes", () => {
    expect(offerDoc).not.toMatch(/[–—]/);
  });
});
