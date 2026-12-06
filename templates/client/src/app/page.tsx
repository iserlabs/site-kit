import { Hero } from "@/components/hero";
import { pageRoutes } from "@/lib/pages";
import { site, summary } from "@/lib/site";

export default function Home() {
  const contact = pageRoutes().find((r) => r.path === "/inquire");
  return (
    <Hero
      title={site.name}
      lede={summary}
      cta={contact ? { href: contact.path, label: contact.label } : undefined}
    />
  );
}
