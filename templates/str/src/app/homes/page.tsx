import type { Metadata } from "next";
import Link from "next/link";
import { homes } from "@/lib/homes";

export const metadata: Metadata = { title: "Homes" };

export default function Homes() {
  return (
    <div className="page">
      <h1>Homes</h1>
      <ul>
        {homes().map((h) => (
          <li key={h.slug}>
            <Link href={`/homes/${h.slug}`}>{h.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
