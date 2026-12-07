import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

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
