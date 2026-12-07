import { describe, expect, it } from "vitest";
import {
  checkInquiryRoute,
  checkListingFacts,
  checkListingPage,
  checkListingSwitches,
  checkListingVercel,
  checkRobots,
  type Fact,
  type Listing,
  listingNotes,
} from "./index";

// Fake listing: no real address, agent or client data.
const base = (): Listing => ({
  listing: { kind: "for-sale", slug: "12-elm-st" },
  launch: { indexable: false, approvedBy: null },
  inquiry: { route: "/api/inquire", sendingApproved: false, approvedBy: null },
  legal: { fairHousingUrl: "https://example.gov/fair-housing", fairHousingLabel: "Fair Housing Notice" },
  photographer: { name: "Pat Lens", licenseConfirmed: true },
  facts: {
    name: { value: "12 Elm St", source: "intake form" },
    town: { value: "Riverton", source: "intake form" },
    state: { value: "NY", source: "intake form" },
    price: { value: "$900,000", source: "intake form" },
    agent: { value: "Sam Example", source: "intake form" },
    broker: { value: "Example Realty", source: "intake form" },
    email: { value: "sam@example.com", source: "intake form" },
    tax: { value: null, label: "property tax", source: "unknown: not read yet" },
  },
});

const page = (o: { footer?: string; head?: string; form?: string; body?: string } = {}) =>
  `<!doctype html><html><head>${o.head ?? '<meta name="robots" content="noindex, nofollow">'}</head><body>${o.body ?? ""}
${o.form ?? '<form class="askf" action="/api/inquire" method="post"></form>'}
<footer>${o.footer ?? 'Listed by Sam Example, <span>Example Realty</span>. <a href="https://example.gov/fair-housing">Fair Housing Notice</a>'}</footer></body></html>`;

const vercel = (extra: { key: string; value: string }[] = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]) => ({
  headers: [
    { source: "/kit/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    {
      source: "/(.*)",
      headers: [
        { key: "Content-Security-Policy", value: "default-src 'self'; frame-ancestors 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=()" },
        { key: "Strict-Transport-Security", value: "max-age=63072000" },
        ...extra,
      ],
    },
  ],
});

describe("checkListingFacts", () => {
  it("passes when every fact names a source, unknowns included", () => {
    expect(checkListingFacts(base())).toEqual([]);
  });
  it("fails a fact with no source", () => {
    const l = base();
    (l.facts as Record<string, Fact>).price = { value: "$900,000" };
    expect(checkListingFacts(l)).toEqual(['fact "price" has no source (say where it was read, and when)']);
  });
  it("fails a value whose source still says unknown", () => {
    const l = base();
    (l.facts as Record<string, Fact>).tax = { value: "$12,000", source: "unknown: not read yet" };
    expect(checkListingFacts(l)[0]).toMatch(/tax.*source says unknown/);
  });
  it("fails when a core fact is dropped", () => {
    const l = base();
    delete (l.facts as Record<string, Fact>).broker;
    expect(checkListingFacts(l)[0]).toMatch(/"broker" is missing/);
  });
});

describe("checkListingSwitches", () => {
  it("refuses sending or launch without who approved it", () => {
    const l = base();
    l.inquiry = { ...l.inquiry, sendingApproved: true };
    l.launch = { ...l.launch, indexable: true };
    const errs = checkListingSwitches(l);
    expect(errs.some((e) => e.includes("sendingApproved"))).toBe(true);
    expect(errs.some((e) => e.includes("launch.indexable"))).toBe(true);
  });
  it("needs the state's Fair Housing notice", () => {
    const l = base();
    l.legal = { ...l.legal, fairHousingUrl: null };
    expect(checkListingSwitches(l)[0]).toMatch(/fairHousingUrl/);
  });
  it("notes an unconfirmed photo license and each unknown fact, without failing", () => {
    const l = base();
    l.photographer = { ...l.photographer, licenseConfirmed: null };
    const notes = listingNotes(l);
    expect(notes[0]).toMatch(/photo license/);
    expect(notes[1]).toMatch(/tax/);
  });
});

describe("checkListingPage", () => {
  it("passes a page with the notice, the brokerage beside the agent, noindex and the kit route", () => {
    expect(checkListingPage(page(), base())).toEqual([]);
  });
  it("fails without the Fair Housing link", () => {
    expect(checkListingPage(page({ footer: "Listed by Sam Example, Example Realty." }), base())).toEqual([
      "no Fair Housing notice link on the page",
    ]);
  });
  it("fails when the brokerage is not next to the agent", () => {
    const far = `Listed by Sam Example. ${"x ".repeat(200)} Example Realty <a href="https://example.gov/fair-housing">notice</a>`;
    expect(checkListingPage(page({ footer: far }), base())[0]).toMatch(/brokerage .* not named next to the agent/);
  });
  it("fails Google Fonts", () => {
    const head = '<meta name="robots" content="noindex"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=X">';
    expect(checkListingPage(page({ head }), base())).toContain("the page loads Google Fonts (fonts must be self-hosted)");
  });
  it("fails a working page with no noindex", () => {
    expect(checkListingPage(page({ head: "" }), base())).toContain("the working page has no noindex tag");
  });
  it("fails a form that posts anywhere but /api/inquire", () => {
    const form = '<form action="https://formspree.io/f/x" method="post"></form>';
    expect(checkListingPage(page({ form }), base())).toEqual(["a form posts to https://formspree.io/f/x, not /api/inquire"]);
  });
  it("on the live copy: noindex until launch, gone after, and no unknown fact once launched", () => {
    const l = base();
    expect(checkListingPage(page({ head: "" }), l, { live: true })).toContain("not launched, but the live page has no noindex tag");
    l.launch = { indexable: true, approvedBy: "agent, 2026-12-06" };
    expect(checkListingPage(page(), l, { live: true })).toContain("launched, but the live page still says noindex");
    expect(checkListingPage(page({ head: "", body: "Unknown: property tax" }), l, { live: true })).toEqual([
      'launched with an unknown fact on the page ("Unknown: ...")',
    ]);
  });
});

describe("checkListingVercel", () => {
  it("passes the kit's headers before launch", () => {
    expect(checkListingVercel(vercel(), base())).toEqual([]);
  });
  it("fails a missing security header", () => {
    const cfg = vercel();
    const all = cfg.headers[1];
    if (all) all.headers = all.headers.filter((h) => h.key !== "Strict-Transport-Security");
    expect(checkListingVercel(cfg, base())).toEqual(["vercel.json: every page needs the Strict-Transport-Security header"]);
  });
  it("fails no site-wide noindex before launch, and a leftover one after", () => {
    expect(checkListingVercel(vercel([]), base())).toEqual(["vercel.json: not launched, so every page needs X-Robots-Tag noindex"]);
    const l = base();
    l.launch = { indexable: true, approvedBy: "agent, 2026-12-06" };
    expect(checkListingVercel(vercel(), l)).toEqual(["vercel.json: launched, but every page still sends X-Robots-Tag noindex"]);
  });
});

describe("checkInquiryRoute and checkRobots", () => {
  const gated = "const sendingOn = () => LISTING.sendingApproved === true && !!LISTING.approvedBy && process.env.INQUIRY_SENDING === 'on';";
  it("passes the gated route and fails one with the gate removed", () => {
    expect(checkInquiryRoute(gated)).toEqual([]);
    expect(checkInquiryRoute("const sendingOn = () => true;")[0]).toMatch(/lost its sending gate/);
    expect(checkInquiryRoute(gated, { sendingApproved: true })[0]).toMatch(/without approvedBy/);
  });
  it("robots stays closed until launch", () => {
    expect(checkRobots("User-agent: *\nDisallow: /\n", base())).toEqual([]);
    expect(checkRobots("User-agent: *\nAllow: /\n", base())[0]).toMatch(/Disallow: \//);
  });
});
