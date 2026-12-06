import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { checkFacts } from "@iserlabs/site-kit/str";
import { describe, expect, it } from "vitest";
import { bookAction, factsFile, type Home, houseRules } from "@/lib/homes";

const home = (extra: Partial<Home> = {}): Home => ({
  slug: "oak",
  name: "Oak",
  guidebook: null,
  facts: {},
  ...extra,
});

describe("facts file", () => {
  it("is valid: every fact sourced and dated, no codes", () => {
    expect(checkFacts(factsFile)).toEqual([]);
  });
});

describe("house rules per booking site", () => {
  it("never allows pets on Booking.com", () => {
    const rules = Object.fromEntries(houseRules().map((r) => [r.label, r.pets]));
    expect(rules["Booking.com"]).toBe("No pets.");
  });
});

describe("book or inquire", () => {
  it("is an inquiry unless the home carries a direct-booking listing id", () => {
    expect(bookAction(home()).label).toBe("Inquire");
    expect(bookAction(home({ booking: { mode: "guesty" } })).label).toBe("Inquire");
    expect(bookAction(home({ booking: { mode: "guesty", listingId: "L1" } })).label).toBe("Book");
  });
});

describe("site rules", () => {
  it("carries no Airbnb or Vrbo link anywhere in the source", () => {
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (
          /\.(tsx?|json)$/.test(f) &&
          !f.endsWith(".test.ts") &&
          /https?:\/\/[^"'\s]*(airbnb|vrbo)\./i.test(readFileSync(p, "utf8"))
        )
          bad.push(p);
      }
    };
    walk(join(process.cwd(), "src"));
    expect(bad).toEqual([]);
  });
});
