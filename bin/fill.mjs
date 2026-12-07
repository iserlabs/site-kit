/** The placeholders a template may carry, filled when `new` copies it into a site. */
export const TOKENS = ["__SITE_NAME__", "__SITE_URL__", "__SITE_SLUG__", "__KIT_VERSION__", "__TODAY__", "__TIME_ZONE__"];

/** Every file in a template is filled except these (a font or image has no text to fill). */
export const isBinary = (file) => /\.(woff2?|png|jpe?g|gif|webp|ico)$/i.test(file);

/** values: { __SITE_NAME__: "...", ... }, one entry per token. */
export function fill(text, values) {
  return TOKENS.reduce((out, token) => out.replaceAll(token, values[token]), text);
}

/** "Hill Stays" -> "hill-stays". The one slug function the command line uses. */
export function slug(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
