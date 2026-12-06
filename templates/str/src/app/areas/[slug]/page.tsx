import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { areas } from "@/lib/homes";

export const dynamicParams = false;

export function generateStaticParams() {
  return areas().map((a) => ({ slug: a.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const area = areas().find((a) => a.slug === slug);
  return { title: area?.name ?? "Area" };
}

export default async function AreaPage({ params }: Props) {
  const { slug } = await params;
  const area = areas().find((a) => a.slug === slug);
  if (!area) notFound();
  return (
    <div className="page">
      <h1>{area.name}</h1>
      <Link className="button" href="/book">
        Inquire
      </Link>
    </div>
  );
}
