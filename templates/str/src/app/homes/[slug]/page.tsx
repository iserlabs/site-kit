import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HouseRules } from "@/components/house-rules";
import { bookAction, homes, shownFacts } from "@/lib/homes";

export const dynamicParams = false;

export function generateStaticParams() {
  return homes().map((h) => ({ slug: h.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const home = homes().find((h) => h.slug === slug);
  return { title: home?.name ?? "Home" };
}

export default async function HomePage({ params }: Props) {
  const { slug } = await params;
  const home = homes().find((h) => h.slug === slug);
  if (!home) notFound();
  const facts = shownFacts(home);
  const action = bookAction(home);
  return (
    <div className="page">
      <h1>{home.name}</h1>
      <Link className="button" href={action.href}>
        {action.label}
      </Link>
      {facts.length ? (
        <dl className="facts">
          {facts.map((f) => (
            <div key={f.label} style={{ display: "contents" }}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {home.guidebook ? (
        <p>
          <a href={home.guidebook}>Guest guidebook</a>
        </p>
      ) : null}
      <HouseRules />
    </div>
  );
}
