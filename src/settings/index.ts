import { createHash } from "node:crypto";
import pkg from "../../package.json";
import { CHANNELS } from "../str/channels";
import profilesData from "./profiles.json";

type Json = Record<string, unknown>;
type PageEntry = { label: string; route: string | null };
type RouteEntry = { label: string; module?: string };
export type ProfileData = {
  label: string;
  /** Template folders copied, in order, into a new site (`new`). */
  layers: string[];
  /** Managed files (see files/) this profile does not take. */
  unmanaged: string[];
  /** What `new` writes into a fresh sitekit.json besides name and url. */
  starter: Json;
  /** The intake form's question set: industry variants, or one fixed variant, and the settings its answers must fill (requires). Null = no client intake. */
  intake: { label: string; variants?: { id: string; label: string }[]; variant?: string; requires?: string[] } | null;
  /** Every page a site may list: its intake label and the route it renders at (null = no starter page). */
  pages: Record<string, PageEntry>;
  /** Each route's nav label (and the module switch that hides it). */
  routes: Record<string, RouteEntry>;
  defaults: Json;
};
const DATA = profilesData as unknown as { shared: Json; profiles: Record<string, ProfileData> };

export type Profile = keyof typeof profilesData.profiles;
export const PROFILES = Object.keys(DATA.profiles) as Profile[];

export function profileData(profile: Profile): ProfileData {
  return DATA.profiles[profile] as ProfileData;
}

export type BookingMode = "inquiry" | "guesty" | "hospitable";
export type SiteHome = { name: string; guidebook?: string | null; booking?: { mode: BookingMode; listingId?: string } };

export type SeoSettings = {
  /** "kit" = the kit's crawler list; an array pins the site's own list (kept identical on adoption). */
  crawlers: "kit" | string[];
  /** "each" = one robots group per crawler; "together" = one group naming them all. */
  crawlerGrouping: "each" | "together";
  disallow: string[];
  /** Extra paths closed to AI crawlers only (added to `disallow` for them). */
  aiDisallow: string[];
  /** When set, the site stays closed to every crawler unless this env var is "1". */
  indexableEnv: string | null;
  sitemap: boolean;
  host: boolean;
};

/** The settings every profile has, defaults laid under what the site wrote. Profile sections (STR) are typed by their own module. */
export type SiteSettings = {
  kit: string;
  profile: Profile;
  name: string;
  url: string;
  /** Read by /create (a one-page site gets the light board). */
  board: "full" | "light";
  /** The house time zone: dates the kit writes and the "as of" line read it. */
  timeZone: string;
  schemaType: string;
  pages: string[];
  phone: { tapToCall: boolean; number: string | null };
  seo: SeoSettings;
  inquiry: { enabled: boolean; askCostAndPayoff: boolean; to?: string };
  modules: Record<string, unknown>;
  facts?: { file: string };
  /** Managed files this site keeps its own copy of (`site-kit files` leaves them alone). */
  keepOwnFiles?: string[];
  /** Words the owner wrote in the intake form. */
  summary?: string;
  story?: string;
  teacher?: string;
  homes?: SiteHome[];
  areas?: string[];
  petsNote?: string;
  intake?: { feeling: string | null; voice: string | null; savedFrom: string };
};

function isObj(v: unknown): v is Json {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Deep merge: objects merge key by key, arrays and scalars from `over` replace `base`. */
function merge<T extends Json>(base: T, over: Json): T {
  const out: Json = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    out[k] = isObj(b) && isObj(v) ? merge(b, v) : v;
  }
  return out as T;
}

/** A phone number as the ban list sees it: digits only, country code 1 dropped. */
function phoneDigest(number: string): string {
  const digits = number.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  return createHash("sha256").update(digits).digest("hex");
}

/** SHA-256 digests of phone numbers that may never appear on a website. The numbers themselves are never stored. */
const BANNED_PHONES: readonly string[] = ["55ace2b69a883a2c3171b6617cd09afef1209a22d5365bbdd38d893fcc1ae8d7"];

export const isBannedPhone = (number: string, banned: readonly string[] = BANNED_PHONES) => banned.includes(phoneDigest(number));
export { phoneDigest };

type Rule = {
  /** Profiles the rule applies to; every profile when omitted. */
  profiles?: Profile[];
  /** The problem in plain words, or nothing when the settings pass. */
  problem: (raw: Json, banned: readonly string[]) => string | undefined;
};

const RULES: Rule[] = [
  {
    problem: (raw) =>
      isObj(raw.seo) && Array.isArray(raw.seo.crawlers) && raw.seo.crawlers.length === 0
        ? 'seo.crawlers must name at least one crawler (or be "kit")'
        : undefined,
  },
  {
    problem: (raw, banned) => {
      const number = isObj(raw.phone) ? raw.phone.number : undefined;
      return typeof number === "string" && isBannedPhone(number, banned) ? "that number may never appear on a website" : undefined;
    },
  },
  {
    profiles: ["str"],
    problem: (raw) =>
      raw.prices !== undefined && raw.prices !== "after-dates" ? "STR sites show no nightly price before dates (Jake 12/6)" : undefined,
  },
  {
    profiles: ["str"],
    problem: (raw) => (raw.otaLinks === true ? "STR sites carry no Airbnb or Vrbo links (Jake 12/6)" : undefined),
  },
  {
    profiles: ["str"],
    problem: (raw) => {
      const g = isObj(raw.modules) && isObj(raw.modules.guestEmails) ? raw.modules.guestEmails : undefined;
      return g?.sendingApproved === true && typeof g.approvedBy !== "string"
        ? "guest email sending needs approvedBy (Jake's approval of the words, dated)"
        : undefined;
    },
  },
  {
    profiles: ["str"],
    problem: (raw) => {
      const allowedOn = isObj(raw.pets) && Array.isArray(raw.pets.allowedOn) ? raw.pets.allowedOn : [];
      const never = Object.values(CHANNELS).find((c) => !c.pets && allowedOn.includes(c.id));
      return never ? `${never.label} never allows pets (Jake 12/1)` : undefined;
    },
  },
  {
    profiles: ["tool"],
    problem: (raw) =>
      isObj(raw.seo) && (raw.seo.sitemap === true || (raw.seo.indexableEnv !== undefined && raw.seo.indexableEnv !== null))
        ? "an internal tool stays closed to every crawler: no sitemap, no launch switch (Jake 12/6)"
        : undefined,
  },
  {
    profiles: ["tool"],
    problem: (raw) => (isObj(raw.inquiry) && raw.inquiry.enabled === true ? "an internal tool carries no inquiry form" : undefined),
  },
];

/** Returns every problem with a settings file, in plain words. Empty = fine. `banned` is the phone-digest list (tests pass their own). */
export function checkSettings(raw: unknown, banned: readonly string[] = BANNED_PHONES): string[] {
  if (!isObj(raw)) return ["sitekit.json must be an object"];
  const errs: string[] = [];
  if (!PROFILES.includes(raw.profile as Profile)) errs.push(`profile must be one of ${PROFILES.join(", ")}`);
  if (typeof raw.name !== "string" || !raw.name.trim()) errs.push("name is required");
  if (typeof raw.url !== "string" || !/^https:\/\/[^/]+$/.test(raw.url)) errs.push("url must be https://domain with no trailing slash");
  for (const rule of RULES) {
    if (rule.profiles && !rule.profiles.includes(raw.profile as Profile)) continue;
    const problem = rule.problem(raw, banned);
    if (problem) errs.push(problem);
  }
  return errs;
}

/** Lays a site's sitekit.json over its profile defaults and checks it. Throws on any problem. */
/** The shape a site passes to `defineSite` (its sitekit.json). Kept for sites that typed their settings with it. */
export type SiteInput = { profile: Profile; name: string; url: string } & Partial<Omit<SiteSettings, "profile" | "name" | "url">>;

export function defineSite(raw: SiteInput | Json): SiteSettings {
  const errs = checkSettings(raw);
  if (errs.length) throw new Error(`sitekit.json: ${errs.join("; ")}`);
  const base = merge(merge({ kit: pkg.version }, DATA.shared), profileData(raw.profile as Profile).defaults);
  return merge(base, raw) as unknown as SiteSettings;
}

/** The first sitekit.json a new site gets: the kit version, what the owner gave, and the profile's starter settings. */
export function newSiteSettings(given: Json): Json {
  const starter = profileData(given.profile as Profile)?.starter ?? {};
  return merge({ kit: pkg.version, ...given }, starter);
}

/**
 * The pages a site lists that have a route in its profile, in the site's order, each route once.
 * Home is left out: it is the site-name link and the first sitemap entry.
 */
export function pageRoutes(site: SiteSettings): { path: string; label: string }[] {
  const { pages, routes } = profileData(site.profile);
  const seen = new Set<string>();
  const out: { path: string; label: string }[] = [];
  for (const slug of site.pages) {
    const path = pages[slug]?.route;
    const route = path ? routes[path] : undefined;
    if (!path || !route || seen.has(path)) continue;
    if (route.module && site.modules[route.module] === false) continue;
    seen.add(path);
    out.push({ path, label: route.label });
  }
  return out;
}

/** Pages a site lists that this kit has no starter page for (named so they are built on the board, never skipped quietly). */
export function pagesWithoutRoute(profile: Profile, listed: string[]): string[] {
  const { pages } = profileData(profile);
  return listed.filter((slug) => !pages[slug]?.route).map((slug) => pages[slug]?.label ?? slug);
}
