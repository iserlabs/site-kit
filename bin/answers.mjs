/**
 * Turns intake answers (the JSON the intake form saves) into a sitekit.json.
 * Only what the answers say goes in; everything else falls back to the profile.
 * Facts are never invented: a missing answer stays missing and `missing` names it.
 */
const BOOKING = {
  "Inquiry form": "inquiry",
  "Guesty direct booking (bought)": "guesty",
  "Hospitable direct booking (bought)": "hospitable",
};

const lines = (s) =>
  String(s ?? "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export function answersToSettings(answers) {
  const a = answers.values ?? answers;
  const profile = answers.profile ?? a.profile;
  const missing = [];
  const need = (k, label) => {
    if (!a[k] || (typeof a[k] === "string" && !a[k].trim())) missing.push(label);
    return a[k];
  };
  const name = need("biz_name", "name");
  const domain = String(a.domain ?? "")
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .toLowerCase();
  if (!domain) missing.push("domain");
  const s = {
    profile,
    name: name ?? "",
    url: domain ? `https://${domain}` : "",
    summary: a.one_line ?? "",
  };
  if (a.contact_email)
    s.inquiry =
      profile === "listing"
        ? { enabled: true, askCostAndPayoff: false, route: "/api/inquire", to: a.contact_email }
        : { enabled: true, askCostAndPayoff: true, to: a.contact_email };
  else missing.push("contact email");
  if (a.footer_phone) s.phone = { placement: "footer", tapToCall: true, number: a.footer_phone };
  if (Array.isArray(a.pages) && a.pages.length)
    s.pages = a.pages.map((p) =>
      p
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, ""),
    );
  if (a.pages?.length === 1) s.board = "light";
  if (profile === "str") {
    s.modules = { booking: BOOKING[a.booking_mode] ?? "inquiry" };
    s.homes = lines(a.homes).map((n, i) => ({ name: n, guidebook: lines(a.guidebooks)[i] ?? null }));
    if (!s.homes.length) missing.push("homes");
    s.areas = lines(a.areas);
    if (a.pets_note) s.petsNote = a.pets_note;
  }
  let listing = null;
  if (profile === "listing") {
    need("agent_name", "agent name");
    need("brokerage", "brokerage");
    need("photographer", "photographer name");
    need("photo_license", "photo license answer");
    listing = listingFacts(a, domain);
  }
  if (a.story) s.story = a.story;
  if (a.teacher) s.teacher = a.teacher;
  s.intake = { feeling: a.feeling_words ?? null, voice: a.voice ?? null, savedFrom: "intake form" };
  return listing ? { settings: s, missing, listing } : { settings: s, missing };
}

const STATES = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  DC: "District of Columbia",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming",
};

/** State Fair Housing rules the kit has read. A state not here leaves legal.fairHousingUrl null for a person to fill. */
export const STATE_LEGAL = {
  NY: {
    fairHousingUrl: "https://dos.ny.gov/fair-housing-notice",
    fairHousingLabel: "New York State Fair Housing Notice",
    fairHousingLaws: "federal, New York State and local",
    openHouseFormUrl: "https://dos.ny.gov/housinganti-discrimination-form-dos-2156",
    rule: "19 NYCRR 175.29(c) website link; 175.29(d) open house notice and form",
  },
};

/**
 * Listing intake answers -> the facts listing.json starts with. Each answered fact names the intake as its
 * source; a blank answer stays null and shows as "Unknown: ..." until someone reads it from the listing.
 */
export function listingFacts(a, domain) {
  const by = a.listing_url ? `intake form, copied from ${a.listing_url}` : "intake form";
  const fact = (v, src = by) =>
    v === undefined || v === null || String(v).trim() === ""
      ? { value: null, source: "unknown: not answered in the intake" }
      : { value: String(v).trim(), source: src };
  const st = String(a.state ?? "")
    .trim()
    .toUpperCase();
  const stateName = STATES[st] ?? null;
  const place = a.town && stateName ? `${String(a.town).trim()}, ${stateName}${a.zip ? ` ${String(a.zip).trim()}` : ""}` : null;
  const priceNum = Number(String(a.price ?? "").replace(/[^0-9.]/g, ""));
  const rental = /rent/i.test(String(a.listing_kind ?? ""));
  return {
    kind: rental ? "for-rent" : "for-sale",
    domain,
    priceAsOf: a.price_as_of ? String(a.price_as_of).trim() : null,
    photographer: {
      name: a.photographer ? String(a.photographer).trim() : null,
      licenseConfirmed: /^yes/i.test(String(a.photo_license ?? "")) ? true : null,
      source: a.photo_license ? `intake form: "${a.photo_license}"` : "unknown: not answered in the intake",
    },
    legal: STATE_LEGAL[st] ? { state: st, ...STATE_LEGAL[st] } : { state: st || null },
    approver: a.decision_maker ? String(a.decision_maker).trim() : null,
    facts: {
      name: fact(a.biz_name),
      town: fact(a.town),
      state: fact(st || null),
      state_name: fact(stateName, stateName ? `${by} (state ${st})` : by),
      zip: fact(a.zip),
      place: fact(place),
      price: { ...fact(a.price), number: Number.isFinite(priceNum) && priceNum > 0 ? priceNum : null },
      agent: fact(a.agent_name),
      broker: fact(a.brokerage),
      email: fact(a.contact_email),
      phone: fact(a.agent_phone),
      tour: fact(a.tour_link),
      photographer: fact(a.photographer),
    },
  };
}
