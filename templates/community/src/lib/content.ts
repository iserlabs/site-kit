import raw from "@/content/content.json";

/**
 * An event. `date` is a plain day (YYYY-MM-DD). A `time` (HH:MM, 24 hour) must come with the
 * `timeZone` it is in (an IANA name such as "America/New_York"), so no time is ever ambiguous.
 */
export type CalendarEvent = {
  title: string;
  date: string;
  time?: string;
  timeZone?: string;
  place?: string;
  note?: string;
};
export type Teaching = { title: string; date?: string; url?: string; note?: string };

/** The community's own words. Empty until written; an empty list means the section is not rendered. */
export const events = raw.events as CalendarEvent[];
export const teachings = raw.teachings as Teaching[];

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "2026-12-06" -> "December 6, 2026". Read as a plain day, so no timezone can shift it. */
export function dayText(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new Error(`event date must be YYYY-MM-DD: ${date}`);
  return `${MONTHS[Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}`;
}

/** "19:30" -> "7:30 PM" (12-hour clock). */
export function timeText(time: string): string {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!m) throw new Error(`event time must be HH:MM: ${time}`);
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** Every problem with the events list, in plain words. Empty = fine. */
export function checkEvents(list: CalendarEvent[]): string[] {
  const errs: string[] = [];
  for (const e of list) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) errs.push(`${e.title}: date must be YYYY-MM-DD`);
    if (e.time && !e.timeZone) errs.push(`${e.title}: a time needs its timeZone`);
  }
  return errs;
}
