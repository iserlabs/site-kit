import type { Metadata } from "next";
import { dayText, events, timeText } from "@/lib/content";

export const metadata: Metadata = { title: "Calendar" };

export default function Calendar() {
  const sorted = [...events].sort(
    (a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""),
  );
  return (
    <div className="page">
      <h1>Calendar</h1>
      {sorted.length ? (
        <ul>
          {sorted.map((e) => (
            <li key={`${e.date}-${e.title}`}>
              <h2>{e.title}</h2>
              <p>
                {dayText(e.date)}
                {e.time ? `, ${timeText(e.time)}${e.timeZone ? ` (${e.timeZone})` : ""}` : ""}
                {e.place ? `, ${e.place}` : ""}
              </p>
              {e.note ? <p>{e.note}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
