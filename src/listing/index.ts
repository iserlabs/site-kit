/**
 * The listing profile's checks (site-kit listing-check). Each returns its problems in plain words; empty = fine.
 * They read what the site folder holds: listing.json (the one source), vercel.json (the hosting rules),
 * api/inquire.js (the showing form's sender) and, once built, site/index.html and live/.
 */

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v : "");

export type Fact = { value: unknown; source?: unknown; label?: string };
export type Listing = {
  listing?: { kind?: string; slug?: string };
  site?: Json;
  launch?: { indexable?: boolean; approvedBy?: string | null };
  inquiry?: { route?: string; sendingApproved?: boolean; approvedBy?: string | null };
  legal?: { fairHousingUrl?: string | null; fairHousingLabel?: string };
  photographer?: { name?: string | null; licenseConfirmed?: boolean | null; source?: string };
  facts?: Record<string, Fact>;
  [k: string]: unknown;
};

/** Facts the page cannot go up without knowing where they came from. */
export const CORE_FACTS = ["name", "town", "state", "price", "agent", "broker", "email"] as const;

const GOOGLE_FONTS = /fonts\.(googleapis|gstatic)\.com/;
const known = (f: Fact | undefined) => f !== undefined && f.value !== null && f.value !== undefined && f.value !== "";

/** Every fact carries a source; a fact with a value names where it was read, never "unknown". */
export function checkListingFacts(l: Listing): string[] {
  const errs: string[] = [];
  const facts = l.facts;
  if (!isObj(facts)) return ["listing.json has no facts"];
  for (const k of CORE_FACTS)
    if (!(k in facts)) errs.push(`fact "${k}" is missing from listing.json (keep it, with value null, until it is known)`);
  for (const [k, f] of Object.entries(facts)) {
    if (k.startsWith("_")) continue;
    if (!isObj(f) || !("value" in f)) {
      errs.push(`fact "${k}" must be { value, source }`);
      continue;
    }
    const src = str(f.source).trim();
    if (!src) errs.push(`fact "${k}" has no source (say where it was read, and when)`);
    else if (known(f as Fact) && /^unknown\b/i.test(src)) errs.push(`fact "${k}" has a value but its source says unknown`);
  }
  return errs;
}

/** Search, sending and launch switches: each "on" needs who approved it. */
export function checkListingSwitches(l: Listing): string[] {
  const errs: string[] = [];
  if (l.inquiry?.sendingApproved === true && !str(l.inquiry.approvedBy).trim())
    errs.push("inquiry.sendingApproved is on without approvedBy (who approved the showing emails, and when)");
  if (l.launch?.indexable === true && !str(l.launch.approvedBy).trim())
    errs.push("launch.indexable is on without approvedBy (who approved the facts for search, and when)");
  if (str(l.inquiry?.route) && l.inquiry?.route !== "/api/inquire")
    errs.push('inquiry.route must be "/api/inquire" (the kit\'s showing route)');
  if (!str(l.legal?.fairHousingUrl)) errs.push("legal.fairHousingUrl is not set (the state's Fair Housing notice the footer links to)");
  return errs;
}

/** Notes, not failures: what a person still has to confirm. */
export function listingNotes(l: Listing): string[] {
  const notes: string[] = [];
  if (l.photographer?.licenseConfirmed !== true)
    notes.push("photo license not confirmed in writing (photographer.licenseConfirmed): confirm it covers the site, print and social");
  const unknown = Object.entries(l.facts ?? {})
    .filter(([k, f]) => !k.startsWith("_") && isObj(f) && !known(f as Fact))
    .map(([k]) => k);
  if (unknown.length) notes.push(`unknown facts shown as "Unknown: ...": ${unknown.join(", ")}`);
  return notes;
}

const stripTags = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ");

/** The built page: Fair Housing link, brokerage beside the agent, no Google Fonts, noindex until launch, the form's route. */
export function checkListingPage(html: string, l: Listing, opts: { live?: boolean } = {}): string[] {
  const errs: string[] = [];
  const fh = str(l.legal?.fairHousingUrl);
  const links = [...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map((m) => ({
    href: m[1],
    text: stripTags(m[2] ?? ""),
  }));
  if (!links.some((a) => (fh && a.href === fh) || /fair housing/i.test(a.text))) errs.push("no Fair Housing notice link on the page");
  const agent = str(l.facts?.agent?.value);
  const broker = str(l.facts?.broker?.value);
  if (agent && broker) {
    const text = stripTags(html);
    let near = false;
    for (let i = text.indexOf(agent); i !== -1; i = text.indexOf(agent, i + 1)) {
      const around = text.slice(Math.max(0, i - 160), i + agent.length + 160);
      if (around.includes(broker)) near = true;
    }
    if (!near) errs.push(`the brokerage (${broker}) is not named next to the agent (${agent})`);
  } else errs.push("agent or brokerage unknown: the page cannot name the brokerage next to the agent");
  if (GOOGLE_FONTS.test(html)) errs.push("the page loads Google Fonts (fonts must be self-hosted)");
  const launched = l.launch?.indexable === true;
  const noindex = /<meta[^>]+name="robots"[^>]+noindex/i.test(html);
  if (!opts.live && !noindex) errs.push("the working page has no noindex tag");
  if (opts.live && !launched && !noindex) errs.push("not launched, but the live page has no noindex tag");
  if (opts.live && launched && noindex) errs.push("launched, but the live page still says noindex");
  const forms = [...html.matchAll(/<form\b[^>]*>/gi)].map((m) => m[0]);
  if (!forms.length) errs.push("no showing form on the page");
  for (const f of forms) {
    const action = /action="([^"]*)"/i.exec(f)?.[1];
    if (action !== "/api/inquire") errs.push(`a form posts to ${action ?? "nowhere"}, not /api/inquire`);
  }
  if (launched && /Unknown: /.test(html)) errs.push('launched with an unknown fact on the page ("Unknown: ...")');
  return errs;
}

const NEED_HEADERS = [
  "Content-Security-Policy",
  "X-Content-Type-Options",
  "Referrer-Policy",
  "X-Frame-Options",
  "Permissions-Policy",
  "Strict-Transport-Security",
];

/** vercel.json: security headers on every page, the kit out of search, noindex everywhere until launch. */
export function checkListingVercel(cfg: unknown, l: Listing): string[] {
  const errs: string[] = [];
  if (!isObj(cfg) || !Array.isArray(cfg.headers)) return ["vercel.json has no headers"];
  const rules = cfg.headers as { source: string; headers: { key: string; value: string }[] }[];
  const all = rules.find((r) => r.source === "/(.*)");
  const keys = new Map((all?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]));
  for (const k of NEED_HEADERS) if (!keys.has(k.toLowerCase())) errs.push(`vercel.json: every page needs the ${k} header`);
  const csp = keys.get("content-security-policy") ?? "";
  if (csp && !/frame-ancestors 'none'/.test(csp))
    errs.push("vercel.json: the security policy must forbid framing (frame-ancestors 'none')");
  if (GOOGLE_FONTS.test(csp)) errs.push("vercel.json: the security policy allows Google Fonts");
  const kit = rules.find((r) => r.source === "/kit/(.*)");
  if (!kit?.headers.some((h) => h.key === "X-Robots-Tag" && /noindex/.test(h.value)))
    errs.push("vercel.json: the private kit needs an X-Robots-Tag noindex header");
  const siteNoindex = /noindex/.test(keys.get("x-robots-tag") ?? "");
  if (l.launch?.indexable !== true && !siteNoindex) errs.push("vercel.json: not launched, so every page needs X-Robots-Tag noindex");
  if (l.launch?.indexable === true && siteNoindex) errs.push("vercel.json: launched, but every page still sends X-Robots-Tag noindex");
  return errs;
}

/** api/inquire.js: the showing form sends nothing until listing.json approves it and the host switch is on. */
export function checkInquiryRoute(js: string, exported?: Json): string[] {
  const errs: string[] = [];
  if (!/LISTING\.sendingApproved === true/.test(js) || !/INQUIRY_SENDING/.test(js) || !/approvedBy/.test(js))
    errs.push("api/inquire.js has lost its sending gate (sendingApproved + approvedBy + INQUIRY_SENDING=on)");
  if (/fonts\.(googleapis|gstatic)\.com/.test(js)) errs.push("api/inquire.js loads Google Fonts");
  if (exported && exported.sendingApproved === true && !str(exported.approvedBy))
    errs.push("api/_listing.json turns sending on without approvedBy");
  return errs;
}

/** robots.txt the build wrote: closed to every crawler until launch. */
export function checkRobots(txt: string, l: Listing): string[] {
  const closed = /^Disallow:\s*\/\s*$/m.test(txt);
  if (l.launch?.indexable !== true && !closed) return ["robots.txt: not launched, so it must say Disallow: /"];
  if (l.launch?.indexable === true && closed) return ["robots.txt: launched, but it still says Disallow: /"];
  return [];
}
