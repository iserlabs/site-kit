/**
 * Which question set each profile asks. The client profile has industry variants (from the
 * old intake-kit presets); STR, community and listing have one each. Profile is always asked first.
 */
export const INTAKE_SETS = {
  client: { label: "A business website", variants: ["professional", "home-services", "restaurant", "wellness"] },
  str: { label: "Homes for guests (short-term rental)", variants: ["str"] },
  community: { label: "A community or personal website", variants: ["community"] },
  listing: { label: "A home for sale (or a $10,000+ a month rental)", variants: ["listing"] },
};

/** Plain labels for the client profile's industry variants (the old intake-kit presets). */
export const VARIANT_LABELS = {
  professional: "Professional services",
  "home-services": "Home services",
  restaurant: "Restaurant or cafe",
  wellness: "Wellness or therapy",
};
