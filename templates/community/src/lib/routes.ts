/** The pages this template can render. A page named in sitekit.json that is not here is skipped. */
export const ROUTES = [
  { path: "/about", label: "About", aliases: ["about", "newcomers"] },
  { path: "/calendar", label: "Calendar", aliases: ["calendar"] },
  {
    path: "/teachings",
    label: "Teachings",
    aliases: ["teachings", "teachings-or-writing", "recordings"],
  },
  { path: "/contact", label: "Contact", aliases: ["contact"] },
];

export function dynamicPaths(): string[] {
  return [];
}
