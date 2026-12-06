import { defineSite } from "@iserlabs/site-kit/settings";
import sitekit from "../../sitekit.json";

/** The site's settings: sitekit.json laid over its profile. Throws at build time if the file breaks a rule. */
export const site = defineSite(sitekit);

type Extras = { summary?: string; story?: string; teacher?: string };
const extras = site as unknown as Extras;
const clean = (s: string | undefined) => (typeof s === "string" && s.trim() ? s.trim() : undefined);

/** Words the site owner wrote in the intake form. Undefined when never given: the section is then not rendered. */
export const summary = clean(extras.summary);
export const story = clean(extras.story);
export const teacher = clean(extras.teacher);

/** Closed to every crawler until the site's switch (settings.seo.indexableEnv) is set to 1 at launch. */
export function indexable(env: Record<string, string | undefined> = process.env): boolean {
  const name = site.seo.indexableEnv;
  return !name || env[name] === "1";
}

export function telHref(number: string): string {
  return `tel:${number.replace(/[^\d+]/g, "")}`;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** JSON-LD for the settings' schemaType. Only what the settings hold: no ratings, no reviews. */
export function schemaOrg(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": site.schemaType,
    name: site.name,
    url: site.url,
    ...(summary ? { description: summary } : {}),
    ...(site.phone.number ? { telephone: site.phone.number } : {}),
  };
}
