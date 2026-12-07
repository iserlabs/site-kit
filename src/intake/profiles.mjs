import data from "../settings/profiles.json" with { type: "json" };

/** Which question set each profile asks (a profile with no intake, the internal tool, is left out). Read from the one profiles table. */
export const INTAKE_SETS = Object.fromEntries(Object.entries(data.profiles).flatMap(([id, p]) => (p.intake ? [[id, p.intake]] : [])));

/** The page registry of a profile: slug -> { label, route }. The form shows the label and saves the slug. */
export const pagesOf = (profile) => data.profiles[profile].pages;
