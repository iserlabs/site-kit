import { looksLikeCode } from "../codes";
import type { BookingMode, SiteSettings } from "../settings";

export { isSecret, revealSecret, type Secret, secret } from "./secret";

/* ---------- Booking channels and the STR section of a site's settings ---------- */

/** Every channel a home can be booked on. `pets: false` means pets are never allowed there, whatever the settings say. */
export const CHANNELS = {
  airbnb: { id: "airbnb", label: "Airbnb", bookingSite: true, pets: true },
  vrbo: { id: "vrbo", label: "Vrbo", bookingSite: true, pets: true },
  booking: { id: "booking", label: "Booking.com", bookingSite: true, pets: false },
  direct: { id: "direct", label: "Direct", bookingSite: false, pets: true },
} as const;
export type Channel = keyof typeof CHANNELS;

/** The settings only an STR site has (profile "str"). */
export type StrSection = {
  prices: "after-dates";
  otaLinks: boolean;
  pets: { allowedOn: Channel[]; feePerStay: number; maxDogs: number; cats: boolean };
  modules: {
    booking?: BookingMode;
    guidebookLinks?: boolean;
    areaPages?: boolean;
    houseRulesPerChannel?: boolean;
    guestEmails?: { enabled?: boolean; sendingApproved?: boolean; approvedBy?: string };
  };
};
const str = (site: SiteSettings) => site as SiteSettings & StrSection;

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
      if (looksLikeCode(key)) errs.push(`${where} looks like an access code; codes never go in a public facts file`);
    }
  }
  return errs;
}

/* ---------- House rules per booking site ---------- */

export type PetRule = { allowed: false } | { allowed: true; feePerStay: number; maxDogs: number; cats: boolean };

/** The pet rule for one channel. Booking.com never allows pets (Jake 12/1): the channel table says so. */
export function petRule(site: SiteSettings, channel: Channel): PetRule {
  const pets = str(site).pets;
  if (!pets || !CHANNELS[channel].pets || !pets.allowedOn.includes(channel)) return { allowed: false };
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
  const siteMode = str(site).modules.booking ?? "inquiry";
  const mode = home.booking?.mode ?? siteMode;
  if (mode !== "inquiry" && !home.booking?.listingId) return { mode: "inquiry" };
  return { mode, listingId: home.booking?.listingId };
}

/* ---------- Guidebook link per home (never codes) ---------- */

/** The guidebook link for a home, or null. Refuses a link that carries a code in it. */
export function guidebookLink(url: string | undefined): string | null {
  if (!url) return null;
  if (!/^https:\/\//.test(url)) throw new Error(`guidebook link must be https: ${url}`);
  if ([...new URL(url).searchParams.keys()].some(looksLikeCode)) throw new Error("guidebook link carries a code in its address");
  return url;
}

/* ---------- Guest emails: built, sending off until Jake approves the words ---------- */

export const GUEST_EMAILS = ["confirmation", "before-arrival", "after-stay"] as const;
export type GuestEmail = (typeof GUEST_EMAILS)[number];

/** True only when direct booking is on AND Jake approved the words (approvedBy is dated). */
export function guestEmailsMaySend(site: SiteSettings): boolean {
  const { guestEmails: g, booking } = str(site).modules;
  const direct = booking === "guesty" || booking === "hospitable";
  return Boolean(direct && g?.enabled && g.sendingApproved && g.approvedBy);
}

/** Call before any guest email leaves. Throws when sending is not approved, so a send can never slip through as a silent no-op. */
export function assertGuestEmailMaySend(site: SiteSettings, email: GuestEmail): void {
  if (!guestEmailsMaySend(site)) throw new Error(`guest email "${email}" is built but sending is off until Jake approves the words`);
}
