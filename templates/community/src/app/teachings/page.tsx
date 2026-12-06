import type { Metadata } from "next";
import { dayText, teachings } from "@/lib/content";

export const metadata: Metadata = { title: "Teachings" };

export default function Teachings() {
  return (
    <div className="page">
      <h1>Teachings</h1>
      {teachings.length ? (
        <ul>
          {teachings.map((t) => (
            <li key={t.title}>
              <h2>{t.url ? <a href={t.url}>{t.title}</a> : t.title}</h2>
              {t.date ? <p>{dayText(t.date)}</p> : null}
              {t.note ? <p>{t.note}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
