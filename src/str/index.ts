import type { BookingMode, Channel, SiteSettings } from "../settings";

export { isSecret, revealSecret, type Secret, secret } from "./secret";

/* ---------- Facts: read from Guesty (read only) at intake, saved in the site, each sourced ---------- */

export type FactSource = { system: "guesty" | "owner" | "jake" | "site"; ref: string; readOn: string };
export type Fact<T = string | number | boolean | string[]> = { value: T; source: FactSource };
export type HomeFacts = {
  slug: string;
  name: string;
  guestyId?: string;
  facts: Record<string, Fact>;
};
export type FactsFile = { readOn: string; homes: HomeFacts[] };

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Every problem with a facts file. A fact with no source, or a source with no date, is a problem. */
export function checkFacts(file: FactsFile): string[] {
  const errs: string[] = [];
  if (!ISO_DAY.test(file.readOn)) errs.push("facts file readOn must be YYYY-MM-DD");
  const slugs = new Set<string>();
  for (const home of file.homes) {
    if (slugs.has(home.slug)) errs.push(`two homes share the slug ${home.slug}`);
    slugs.add(home.slug);
    for (const [key, fact] of Object.entries(home.facts)) {
      const where = `${home.slug}.${key}`;
      if (!fact.source?.ref) errs.push(`${where} has no source`);
      else if (!ISO_DAY.test(fact.source.readOn)) errs.push(`${where} source has no read date`);
      if (/(door|gate|lock|wifi|wi-fi|password|code)/i.test(key))
        errs.push(`${where} looks like an access code; codes never go in a public facts file`);
    }
  }
  return errs;
}

/** Reads one fact's value; undefined when the fact was never recorded (render a marked gap, never a guess). */
export function fact<T = string>(home: HomeFacts, key: string): T | undefined {
  return home.facts[key]?.value as T | undefined;
}

/* ---------- House rules per booking site ---------- */

export type PetRule = { allowed: false } | { allowed: true; feePerStay: number; maxDogs: number; cats: boolean };

/** The pet rule for one booking site. Booking.com never allows pets (Jake 12/1). */
export function petRule(site: SiteSettings, channel: Channel): PetRule {
  const pets = site.pets;
  if (!pets || channel === "booking" || !pets.allowedOn.includes(channel)) return { allowed: false };
  return { allowed: true, feePerStay: pets.feePerStay, maxDogs: pets.maxDogs, cats: pets.cats };
}

/** One plain line per booking site, for a house-rules block. */
export function petLine(rule: PetRule): string {
  if (!rule.allowed) return "No pets.";
  const dogs = rule.maxDogs === 1 ? "1 dog" : `up to ${rule.maxDogs} dogs`;
  return `Dogs welcome, ${dogs}, $${rule.feePerStay} per stay.${rule.cats ? "" : " No cats."}`;
}

/* ---------- Booking switch ---------- */

export type HomeBooking = { mode: BookingMode; listingId?: string };

/** How a home books. Inquiry unless the owner bought direct booking and the home carries its listing id. */
export function bookingFor(site: SiteSettings, home: { booking?: HomeBooking }): HomeBooking {
  const siteMode = (site.modules.booking as BookingMode | undefined) ?? "inquiry";
  const mode = home.booking?.mode ?? siteMode;
  if (mode !== "inquiry" && !home.booking?.listingId) return { mode: "inquiry" };
  return { mode, listingId: home.booking?.listingId };
}

/* ---------- Guidebook link per home (never codes) ---------- */

/** The guidebook link for a home, or null. Refuses a link that carries a code in it. */
export function guidebookLink(url: string | undefined): string | null {
  if (!url) return null;
  if (!/^https:\/\//.test(url)) throw new Error(`guidebook link must be https: ${url}`);
  if (/[?&](code|pin|wifi|password)=/i.test(url)) throw new Error("guidebook link carries a code in its address");
  return url;
}

/* ---------- Guest emails: built, sending off until Jake approves the words ---------- */

export const GUEST_EMAILS = ["confirmation", "before-arrival", "after-stay"] as const;
export type GuestEmail = (typeof GUEST_EMAILS)[number];

/** True only when direct booking is on AND Jake approved the words (approvedBy is dated). */
export function guestEmailsMaySend(site: SiteSettings): boolean {
  const g = site.modules.guestEmails as { enabled?: boolean; sendingApproved?: boolean; approvedBy?: string } | undefined;
  const direct = site.modules.booking === "guesty" || site.modules.booking === "hospitable";
  return Boolean(direct && g?.enabled && g.sendingApproved && g.approvedBy);
}

/** Call before any guest email leaves. Throws when sending is not approved, so a send can never slip through as a silent no-op. */
export function assertGuestEmailMaySend(site: SiteSettings, email: GuestEmail): void {
  if (!guestEmailsMaySend(site)) throw new Error(`guest email "${email}" is built but sending is off until Jake approves the words`);
}
