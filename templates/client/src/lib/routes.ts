/** The pages this template can render. A page named in sitekit.json that is not here is skipped. */
export const ROUTES = [
  { path: "/services", label: "Services", aliases: ["services"] },
  { path: "/work", label: "Work", aliases: ["work", "gallery"] },
  { path: "/about", label: "About", aliases: ["about"] },
  { path: "/inquire", label: "Contact", aliases: ["inquire", "contact", "get-a-quote"] },
];

export function dynamicPaths(): string[] {
  return [];
}
