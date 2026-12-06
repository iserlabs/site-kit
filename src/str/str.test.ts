import { describe, expect, it } from "vitest";
import { defineSite } from "../settings";
import {
  assertGuestEmailMaySend,
  bookingFor,
  checkFacts,
  guestEmailsMaySend,
  guidebookLink,
  isSecret,
  petLine,
  petRule,
  revealSecret,
  secret,
} from ".";

const s = defineSite({ profile: "str", name: "T", url: "https://t.com" });
const src = { system: "guesty" as const, ref: "listing 1", readOn: "2026-12-06" };

describe("sealed codes", () => {
  it("never prints", () => {
    const code = secret("4821");
    expect(`${code}`).toBe("[secret]");
    expect(JSON.stringify({ code })).toBe('{"code":"[secret]"}');
    expect(Object.keys(code)).not.toContain("4821");
    expect(isSecret(code)).toBe(true);
    expect(revealSecret(code)).toBe("4821");
  });
});

describe("facts", () => {
  it("passes a sourced file", () => {
    expect(checkFacts({ readOn: "2026-12-06", homes: [{ slug: "a", name: "A", facts: { bedrooms: { value: 2, source: src } } }] })).toEqual(
      [],
    );
  });
  it("refuses a fact with no source, a source with no date, a code, and a repeated slug", () => {
    const errs = checkFacts({
      readOn: "Dec 6",
      homes: [
        {
          slug: "a",
          name: "A",
          facts: { beds: { value: 2, source: { ...src, ref: "" } }, sleeps: { value: 4, source: { ...src, readOn: "" } } },
        },
        { slug: "a", name: "B", facts: { doorCode: { value: "1234", source: src } } },
      ],
    }).join(" | ");
    for (const w of ["readOn", "no source", "no read date", "access code", "share the slug"]) expect(errs).toContain(w);
  });
});

describe("house rules per booking site", () => {
  it("Booking.com never allows pets, even if settings say so", () => {
    expect(petRule(s, "booking")).toEqual({ allowed: false });
  });
  it("Airbnb and Vrbo: dogs, fee per stay, no cats; direct follows the list", () => {
    expect(petLine(petRule(s, "airbnb"))).toBe("Dogs welcome, up to 2 dogs, $100 per stay. No cats.");
    expect(petRule(s, "vrbo").allowed).toBe(true);
    expect(petRule(s, "direct").allowed).toBe(false);
  });
});

describe("booking switch", () => {
  it("inquiry by default; direct only with a listing id", () => {
    expect(bookingFor(s, {})).toEqual({ mode: "inquiry" });
    expect(bookingFor(s, { booking: { mode: "guesty" } })).toEqual({ mode: "inquiry" });
    expect(bookingFor(s, { booking: { mode: "guesty", listingId: "abc" } })).toEqual({ mode: "guesty", listingId: "abc" });
  });
});

describe("guidebook link", () => {
  it("refuses a code in the address and plain http", () => {
    expect(guidebookLink("https://guide.example.com/52")).toBe("https://guide.example.com/52");
    expect(() => guidebookLink("https://g.com/x?code=1234")).toThrow();
    expect(() => guidebookLink("http://g.com/x")).toThrow();
    expect(guidebookLink(undefined)).toBeNull();
  });
});

describe("guest emails", () => {
  it("built with sending off; a send throws instead of slipping through", () => {
    expect(guestEmailsMaySend(s)).toBe(false);
    expect(() => assertGuestEmailMaySend(s, "confirmation")).toThrow(/sending is off/);
    const on = defineSite({
      profile: "str",
      name: "T",
      url: "https://t.com",
      modules: { booking: "guesty", guestEmails: { enabled: true, sendingApproved: true, approvedBy: "Jake 2026-12-20" } },
    });
    expect(guestEmailsMaySend(on)).toBe(true);
    const noDirect = defineSite({
      profile: "str",
      name: "T",
      url: "https://t.com",
      modules: { guestEmails: { enabled: true, sendingApproved: true, approvedBy: "Jake 2026-12-20" } },
    });
    expect(guestEmailsMaySend(noDirect)).toBe(false);
  });
});
