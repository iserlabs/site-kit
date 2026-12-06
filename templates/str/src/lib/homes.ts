import type { Channel } from "@iserlabs/site-kit/settings";
import {
  bookingFor,
  type FactsFile,
  guidebookLink,
  type HomeBooking,
  type HomeFacts,
  petLine,
  petRule,
} from "@iserlabs/site-kit/str";
import factsJson from "@/content/facts.json";
import { site, slugify } from "./site";

export type Home = {
  slug: string;
  name: string;
  /** Link to the guest guidebook. Never carries a door or Wi-Fi code. */
  guidebook: string | null;
  booking?: HomeBooking;
  /** Each fact carries its source and the day it was read. */
  facts: HomeFacts["facts"];
};

type SettingsHome = { name: string; guidebook?: string | null; booking?: HomeBooking };

/** Facts read from the booking system at intake and saved in the site. Refreshed on request, never on every deploy. */
export const factsFile = factsJson as unknown as FactsFile;

/** The homes named in sitekit.json, joined (by slug) with whatever sourced facts the facts file holds. */
export function homes(): Home[] {
  const named = (site as unknown as { homes?: SettingsHome[] }).homes ?? [];
  const bySlug = new Map<string, Home>();
  for (const h of named) {
    const slug = slugify(h.name);
    bySlug.set(slug, {
      slug,
      name: h.name,
      guidebook: guidebookLink(h.guidebook ?? undefined),
      booking: h.booking,
      facts: {},
    });
  }
  for (const f of factsFile.homes) {
    const have = bySlug.get(f.slug);
    bySlug.set(f.slug, {
      slug: f.slug,
      name: have?.name ?? f.name,
      guidebook: have?.guidebook ?? null,
      booking: have?.booking,
      facts: f.facts,
    });
  }
  return [...bySlug.values()];
}

export function areas(): { slug: string; name: string }[] {
  const named = (site as unknown as { areas?: string[] }).areas ?? [];
  return named.map((name) => ({ slug: slugify(name), name }));
}

export const BOOKING_SITES: { channel: Channel; label: string }[] = [
  { channel: "airbnb", label: "Airbnb" },
  { channel: "vrbo", label: "Vrbo" },
  { channel: "booking", label: "Booking.com" },
];

/** One pet line per booking site (Booking.com never allows pets). */
export function houseRules(): { label: string; pets: string }[] {
  return BOOKING_SITES.map(({ channel, label }) => ({
    label,
    pets: petLine(petRule(site, channel)),
  }));
}

/** Inquiry until the owner buys direct booking and the home carries its listing id. No Airbnb or Vrbo links, ever. */
export function bookAction(home: Home): { label: string; href: string } {
  const b = bookingFor(site, home);
  const listing = b.listingId ? `&listing=${encodeURIComponent(b.listingId)}` : "";
  return {
    label: b.mode === "inquiry" ? "Inquire" : "Book",
    href: `/book?home=${home.slug}${listing}`,
  };
}

/** Facts worth showing guests. A nightly price never appears: real prices come after dates or in the reply. */
export function shownFacts(home: Home): { label: string; value: string }[] {
  return Object.entries(home.facts)
    .filter(([key]) => !/price|rate|nightly|fee/i.test(key))
    .map(([key, f]) => ({
      label: key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()),
      value: Array.isArray(f.value) ? f.value.join(", ") : String(f.value),
    }));
}
