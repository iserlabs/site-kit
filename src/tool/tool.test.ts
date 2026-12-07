import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asOf, asOfHtml, checkToolJob, checkToolPage, checkToolVercel, installLine, phoneFits, phoneHints, toolHead } from "./index";

const TZ = "America/New_York";
const good = (body = "") =>
  `<!doctype html><html><head>${toolHead("Usage")}</head><body>${asOfHtml(new Date("2026-12-06T11:15:00Z"), TZ)}${body}</body></html>`;

describe("asOf", () => {
  it("reads in Eastern time on a 12-hour clock", () => {
    expect(asOf(new Date("2026-12-06T11:15:00Z"), TZ)).toBe("as of 6:15 AM ET, Sun Dec 6");
  });
  it("names the zone it is read in", () => {
    expect(asOf(new Date("2026-12-06T11:15:00Z"), "America/Los_Angeles")).toBe("as of 3:15 AM PT, Sun Dec 6");
  });
  it("crosses midnight east of UTC correctly", () => {
    expect(asOf(new Date("2026-12-07T04:30:00Z"), TZ)).toBe("as of 11:30 PM ET, Sun Dec 6");
  });
});

describe("checkToolPage", () => {
  it("passes a page built from the kit head", () => {
    expect(checkToolPage(good('<div class="sk-scroll"><table></table></div>'))).toEqual([]);
  });
  it("names every missing piece", () => {
    const errs = checkToolPage("<html><body><table></table></body></html>");
    expect(errs.join("\n")).toMatch(/viewport/);
    expect(errs.join("\n")).toMatch(/noindex/);
    expect(errs.join("\n")).toMatch(/as of/);
  });
  it("refuses Google Fonts", () => {
    expect(checkToolPage(good('<link href="https://fonts.googleapis.com/css2?family=X">'))).toHaveLength(1);
  });
});

describe("phone width", () => {
  it("hints at wide fixed sizes and bare tables, ignoring max-width", () => {
    expect(phoneHints('<div style="width: 960px"></div><table></table>', 390)).toHaveLength(2);
    expect(phoneHints('<div style="max-width: 1200px; width: 320px"></div><div class="sk-scroll"><table></table></div>', 390)).toEqual([]);
  });
  it("fails a page the phone has to shrink (Wednesday Run Sheet, 12/6: 530 wide at 390)", () => {
    expect(phoneFits({ innerWidth: 530, scrollWidth: 530 }, 390)).toHaveLength(1);
    expect(phoneFits({ innerWidth: 390, scrollWidth: 410 }, 390)).toHaveLength(1);
    expect(phoneFits({ innerWidth: 390, scrollWidth: 390 }, 390)).toEqual([]);
  });
});

describe("checkToolVercel", () => {
  it("passes the kit's own vercel.json and fails one without the header", () => {
    const shipped = JSON.parse(readFileSync(new URL("../../templates/tool/vercel.json", import.meta.url), "utf8"));
    expect(checkToolVercel(shipped)).toEqual([]);
    expect(checkToolVercel({ outputDirectory: "public", headers: [] })).toHaveLength(1);
    expect(checkToolVercel({ headers: [] })).toHaveLength(2);
  });
});

describe("jobs", () => {
  const job = { name: "sync-board", onCalendar: "Tue 20:00", command: ["bash", "publish.sh"], env: { TZ: "America/New_York" } };
  it("writes the one install line for the box", () => {
    expect(installLine(job)).toBe("install-job.sh sync-board 'Tue 20:00' --env TZ=America/New_York -- bash publish.sh");
  });
  it("refuses a secret in the job's env", () => {
    expect(checkToolJob({ ...job, env: { VERCEL_TOKEN: "x" } })).toHaveLength(1);
    expect(checkToolJob(job)).toEqual([]);
  });
});
