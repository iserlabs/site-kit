import { describe, expect, it } from "vitest";
import { checkEvents, dayText, events, timeText } from "@/lib/content";

describe("calendar events", () => {
  it("the content file has no ambiguous dates or times", () => {
    expect(checkEvents(events)).toEqual([]);
  });
  it("reads a day as a plain day and times on a 12-hour clock", () => {
    expect(dayText("2026-12-06")).toBe("December 6, 2026");
    expect(timeText("19:30")).toBe("7:30 PM");
    expect(timeText("00:05")).toBe("12:05 AM");
  });
  it("refuses a time with no timezone", () => {
    expect(checkEvents([{ title: "Sit", date: "2026-12-06", time: "19:30" }])).toHaveLength(1);
  });
});
