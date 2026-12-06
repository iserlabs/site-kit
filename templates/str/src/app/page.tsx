import Link from "next/link";
import { Hero } from "@/components/hero";
import { areas, homes } from "@/lib/homes";
import { site, summary } from "@/lib/site";

export default function Home() {
  return (
    <>
      <Hero title={site.name} lede={summary} cta={{ href: "/book", label: "Inquire" }} />
      {homes().length ? (
        <section className="page">
          <h2>Homes</h2>
          <ul>
            {homes().map((h) => (
              <li key={h.slug}>
                <Link href={`/homes/${h.slug}`}>{h.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {areas().length ? (
        <section className="page">
          <h2>Areas</h2>
          <ul>
            {areas().map((a) => (
              <li key={a.slug}>
                <Link href={`/areas/${a.slug}`}>{a.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
