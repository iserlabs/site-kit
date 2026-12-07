import { pageRoutes } from "@iserlabs/site-kit/settings";
import { Hero } from "@/components/hero";
import { site, summary } from "@/lib/site";

export default function Home() {
  const contact = pageRoutes(site).find((r) => r.path === "/inquire");
  return (
    <Hero
      title={site.name}
      lede={summary}
      cta={contact ? { href: contact.path, label: contact.label } : undefined}
    />
  );
}
