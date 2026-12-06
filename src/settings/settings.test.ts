import { describe, expect, it } from "vitest";
import { checkSettings, defineSite, upgraded } from ".";

const base = { profile: "str", name: "Test Stays", url: "https://teststays.com" } as const;

describe("settings", () => {
  it("lays the site over its profile", () => {
    const s = defineSite(base);
    expect(s.kitUpdates).toBe("on-request");
    expect(s.kit).toMatch(/^\d+\.\d+\.\d+$/);
    expect(s.kit).not.toBe("0.1.0");
    expect(s.phone.placement).toBe("footer");
    expect(s.modules.booking).toBe("inquiry");
    expect(s.prices).toBe("after-dates");
    expect(s.pets?.allowedOn).toEqual(["airbnb", "vrbo"]);
    expect(s.schemaType).toBe("LodgingBusiness");
  });
  it("lets the site override a profile default", () => {
    const s = defineSite({ ...base, modules: { booking: "guesty" } });
    expect(s.modules.booking).toBe("guesty");
    expect(s.modules.areaPages).toBe(true);
  });
  it("every upgrade is off until switched on", () => {
    expect(upgraded(defineSite(base), "kitCrawlers")).toBe(false);
    expect(upgraded(defineSite({ ...base, upgrades: { kitCrawlers: true } }), "kitCrawlers")).toBe(true);
  });
  it.each([
    [{ ...base, profile: "blog" }, "profile"],
    [{ ...base, url: "https://x.com/" }, "url"],
    [{ ...base, url: "http://x.com" }, "url"],
    [{ ...base, kitUpdates: "batched" }, "on-request"],
    [{ ...base, phone: { placement: "header" } }, "footer"],
    [{ ...base, phone: { number: "(201) 321-5446" } }, "never appear"],
    [{ ...base, prices: "from-nightly" }, "no nightly price"],
    [{ ...base, otaLinks: true }, "Airbnb or Vrbo"],
    [{ ...base, pets: { allowedOn: ["airbnb", "booking"] } }, "Booking.com"],
    [{ ...base, modules: { guestEmails: { sendingApproved: true } } }, "approvedBy"],
    [{ ...base, upgrades: { x: "yes" } }, "on/off"],
  ])("refuses %j", (raw, words) => {
    expect(checkSettings(raw).join(" ")).toContain(words);
    expect(() => defineSite(raw as never)).toThrow();
  });
  it("client and community profiles carry no STR defaults", () => {
    const c = defineSite({ ...base, profile: "client" });
    expect(c.pets).toBeUndefined();
    expect(c.schemaType).toBe("LocalBusiness");
    expect(defineSite({ ...base, profile: "community" }).modules.events).toBe(true);
  });
});
