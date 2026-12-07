/**
 * Turns intake answers (the JSON the intake form saves) into the settings a person gave.
 * Only what the answers say goes in; everything else falls back to the profile (`site-kit new` and
 * `site-kit answers` then add the kit version and the profile's starter settings, one way for both).
 * Facts are never invented: a missing answer stays missing and `missing` names it.
 */
import profiles from "../src/settings/profiles.json" with { type: "json" };
import { slug } from "./fill.mjs";

/** The booking_mode answers as the intake form words them (src/intake/questions/str.json). */
export const BOOKING = {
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
  if (a.contact_email) s.inquiry = { to: a.contact_email };
  else missing.push("contact email");
  if (a.footer_phone) s.phone = { number: a.footer_phone };
  if (Array.isArray(a.pages) && a.pages.length) s.pages = a.pages.map(slug);
  if (a.pages?.length === 1) s.board = "light";
  if (a.booking_mode) s.modules = { booking: BOOKING[a.booking_mode] ?? "inquiry" };
  if (a.homes) s.homes = lines(a.homes).map((n, i) => ({ name: n, guidebook: lines(a.guidebooks)[i] ?? null }));
  if (a.areas) s.areas = lines(a.areas);
  if (a.pets_note) s.petsNote = a.pets_note;
  if (a.story) s.story = a.story;
  if (a.teacher) s.teacher = a.teacher;
  s.intake = { feeling: a.feeling_words ?? null, voice: a.voice ?? null, savedFrom: "intake form" };
  for (const key of profiles.profiles[profile]?.intake?.requires ?? []) if (!s[key]?.length) missing.push(key);
  return { settings: s, missing };
}
