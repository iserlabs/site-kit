import type { Metadata } from "next";
import Link from "next/link";
import { areas } from "@/lib/homes";

export const metadata: Metadata = { title: "Areas" };

export default function Areas() {
  return (
    <div className="page">
      <h1>Areas</h1>
      <ul>
        {areas().map((a) => (
          <li key={a.slug}>
            <Link href={`/areas/${a.slug}`}>{a.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
