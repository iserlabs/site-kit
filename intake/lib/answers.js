/**
 * The file the form saves, and what `site-kit answers` / `site-kit new --answers` read:
 *   { profile, variant, values }
 * `values` is every field the visitor touched, by field name. Empty answers are left out so
 * the kit asks only for what is genuinely missing.
 */
export function buildAnswersFile(profile, variant, values){
  const kept = {};
  for (const [k, v] of Object.entries(values || {})){
    if (Array.isArray(v) ? v.length : typeof v === 'string' && v.trim() !== '') kept[k] = v;
  }
  return { profile, variant, values: kept };
}

export const ANSWERS_FILENAME = 'sitekit-answers.json';
