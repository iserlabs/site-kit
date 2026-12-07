import { areas, homes } from "./homes";

export function dynamicPaths(): string[] {
  return [...homes().map((h) => `/homes/${h.slug}`), ...areas().map((a) => `/areas/${a.slug}`)];
}
