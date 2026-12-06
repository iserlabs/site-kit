import type { Metadata } from "next";
import { services } from "@/lib/content";

export const metadata: Metadata = { title: "Services" };

export default function Services() {
  return (
    <div className="page">
      <h1>Services</h1>
      {services.length ? (
        <ul>
          {services.map((s) => (
            <li key={s.name}>
              <h2>{s.name}</h2>
              {s.description ? <p>{s.description}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
