import pkg from "../../package.json";
import profilesData from "./profiles.json";

export type Profile = "client" | "str" | "community" | "tool" | "listing";
export const PROFILES: readonly Profile[] = ["client", "str", "community", "tool", "listing"];

export type Channel = "airbnb" | "vrbo" | "booking" | "direct";
export type BookingMode = "inquiry" | "guesty" | "hospitable";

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

export type SiteSettings = {
  kit: string;
  profile: Profile;
  name: string;
  url: string;
  kitUpdates: "on-request";
  board: "full" | "light";
  schemaType: string;
  pages: string[];
  phone: { placement: "footer"; tapToCall: boolean; number: string | null };
  hero: { minHeight: string[]; heightLadder: number[] };
  fonts: { selfHosted: boolean };
  seo: SeoSettings;
  inquiry: { enabled: boolean; askCostAndPayoff: boolean; to?: string };
  modules: Record<string, unknown>;
  upgrades: Record<string, boolean>;
  brand?: { colors?: Record<string, string>; fonts?: Record<string, string> };
  prices?: "after-dates";
  otaLinks?: boolean;
  facts?: { source: string; refresh: string; file?: string };
  pets?: { allowedOn: Channel[]; feePerStay: number; maxDogs: number; cats: boolean };
  [extra: string]: unknown;
};

/** What a site writes in sitekit.json: profile, name and url are required; the rest falls back to the profile. */
export type SiteInput = { profile: Profile; name: string; url: string } & Partial<Omit<SiteSettings, "profile" | "name" | "url">>;

type Json = Record<string, unknown>;

function isObj(v: unknown): v is Json {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Deep merge: objects merge key by key, arrays and scalars from `over` replace `base`. */
export function merge<T extends Json>(base: T, over: Json): T {
  const out: Json = { ...base };
  for (const [k, v] of Object.entries(over)) {
    const b = out[k];
    out[k] = isObj(b) && isObj(v) ? merge(b, v) : v;
  }
  return out as T;
}

const SITE_PHONE_BANS = [/^\+?1?\s*\(?201\)?[\s.-]*321[\s.-]*5446$/];

/** Returns every problem with a settings file, in plain words. Empty = fine. */
export function checkSettings(raw: unknown): string[] {
  const errs: string[] = [];
  if (!isObj(raw)) return ["sitekit.json must be an object"];
  if (!PROFILES.includes(raw.profile as Profile)) errs.push(`profile must be one of ${PROFILES.join(", ")}`);
  if (typeof raw.name !== "string" || !raw.name.trim()) errs.push("name is required");
  if (typeof raw.url !== "string" || !/^https:\/\/[^/]+$/.test(raw.url)) errs.push("url must be https://domain with no trailing slash");
  if (raw.kitUpdates !== undefined && raw.kitUpdates !== "on-request") errs.push('kitUpdates can only be "on-request" (Jake 12/6)');
  const phone = raw.phone;
  if (isObj(phone)) {
    if (phone.placement !== undefined && phone.placement !== "footer") errs.push("phone goes in the footer only (Jake 12/6)");
    if (typeof phone.number === "string" && SITE_PHONE_BANS.some((re) => re.test(phone.number as string)))
      errs.push("that number may never appear on a website");
  }
  if (raw.profile === "str") {
    if (raw.prices !== undefined && raw.prices !== "after-dates") errs.push("STR sites show no nightly price before dates (Jake 12/6)");
    if (raw.otaLinks === true) errs.push("STR sites carry no Airbnb or Vrbo links (Jake 12/6)");
    const mods = raw.modules;
    if (
      isObj(mods) &&
      isObj(mods.guestEmails) &&
      mods.guestEmails.sendingApproved === true &&
      typeof mods.guestEmails.approvedBy !== "string"
    )
      errs.push("guest email sending needs approvedBy (Jake's approval of the words, dated)");
    const pets = raw.pets;
    if (isObj(pets) && Array.isArray(pets.allowedOn) && pets.allowedOn.includes("booking"))
      errs.push("Booking.com never allows pets (Jake 12/1)");
  }
  if (raw.profile === "tool") {
    const seo = raw.seo;
    if (isObj(seo) && (seo.sitemap === true || (seo.indexableEnv !== undefined && seo.indexableEnv !== null)))
      errs.push("an internal tool stays closed to every crawler: no sitemap, no launch switch (Jake 12/6)");
    if (isObj(raw.inquiry) && raw.inquiry.enabled === true) errs.push("an internal tool carries no inquiry form");
  }
  if (raw.profile === "listing") {
    const mods = raw.modules;
    if (
      isObj(mods) &&
      isObj(mods.showingForm) &&
      mods.showingForm.sendingApproved === true &&
      typeof mods.showingForm.approvedBy !== "string"
    )
      errs.push("showing form sending needs approvedBy (who approved the emails, dated)");
    if (isObj(raw.inquiry) && raw.inquiry.route !== undefined && raw.inquiry.route !== "/api/inquire")
      errs.push('a listing showing form posts to the kit route, "/api/inquire"');
    const seo = raw.seo;
    if (isObj(seo) && seo.indexableEnv !== undefined && seo.indexableEnv !== null)
      errs.push("a listing opens to search from listing.json launch.indexable, not an env switch");
  }
  const up = raw.upgrades;
  if (up !== undefined && (!isObj(up) || Object.values(up).some((v) => typeof v !== "boolean")))
    errs.push("upgrades must be on/off switches");
  return errs;
}

/** Lays a site's sitekit.json over its profile defaults and checks it. Throws on any problem. */
export function defineSite(raw: SiteInput | Json): SiteSettings {
  const errs = checkSettings(raw);
  if (errs.length) throw new Error(`sitekit.json: ${errs.join("; ")}`);
  const input = raw as Json;
  const data = profilesData as unknown as { shared: Json; profiles: Record<Profile, Json> };
  const { label: _label, ...profileDefaults } = data.profiles[input.profile as Profile];
  const base = merge(merge({ kit: pkg.version }, data.shared), profileDefaults);
  return merge(base, input) as SiteSettings;
}

/** True only when the site switched that upgrade on. Every upgrade is off until Jake picks it on a board. */
export function upgraded(site: SiteSettings, name: string): boolean {
  return site.upgrades[name] === true;
}
