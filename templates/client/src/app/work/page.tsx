import type { Metadata } from "next";
import { work } from "@/lib/content";

export const metadata: Metadata = { title: "Work" };

export default function Work() {
  return (
    <div className="page">
      <h1>Work</h1>
      {work.length ? (
        <ul>
          {work.map((w) => (
            <li key={w.title}>
              <h2>{w.url ? <a href={w.url}>{w.title}</a> : w.title}</h2>
              {w.description ? <p>{w.description}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
