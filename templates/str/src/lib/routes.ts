import { areas, homes } from "./homes";

/** The pages this template can render. A page named in sitekit.json that is not here is skipped. */
export const ROUTES = [
  { path: "/homes", label: "Homes", aliases: ["homes"] },
  { path: "/areas", label: "Areas", aliases: ["areas"] },
  { path: "/good-to-know", label: "Good to know", aliases: ["good-to-know"] },
  { path: "/book", label: "Inquire", aliases: ["book", "contact"] },
];

export function dynamicPaths(): string[] {
  return [...homes().map((h) => `/homes/${h.slug}`), ...areas().map((a) => `/areas/${a.slug}`)];
}
