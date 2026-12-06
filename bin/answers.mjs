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
  if (a.contact_email) s.inquiry = { enabled: true, askCostAndPayoff: true, to: a.contact_email };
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
  if (a.story) s.story = a.story;
  if (a.teacher) s.teacher = a.teacher;
  s.intake = { feeling: a.feeling_words ?? null, voice: a.voice ?? null, savedFrom: "intake form" };
  return { settings: s, missing };
}
