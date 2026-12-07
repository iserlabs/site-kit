import Link from "next/link";
import { pageRoutes } from "@iserlabs/site-kit/settings";
import { site } from "@/lib/site";

/** Name and page links. The phone number never goes here: it lives in the footer only. */
export function Header() {
  return (
    <header className="site-header">
      <Link href="/" className="site-name">
        {site.name}
      </Link>
      <nav aria-label="Main">
        {pageRoutes(site).map((r) => (
          <Link key={r.path} href={r.path}>
            {r.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
