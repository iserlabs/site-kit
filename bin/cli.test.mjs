import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { answersToSettings } from "./answers.mjs";
import { normalize } from "./lib.mjs";

const CLI = new URL("./site-kit.mjs", import.meta.url).pathname;
const run = (...args) => {
  try {
    return { code: 0, out: execFileSync("node", [CLI, ...args], { encoding: "utf8" }) };
  } catch (e) {
    return { code: e.status, out: String(e.stdout) };
  }
};

describe("answers to settings", () => {
  it("STR answers fill homes, guidebooks and booking; nothing invented", () => {
    const { settings, missing } = answersToSettings({
      profile: "str",
      values: {
        biz_name: "Hill Stays",
        domain: "https://www.HillStays.com/",
        contact_email: "hi@hillstays.com",
        homes: "Oak\nPine",
        guidebooks: "https://g.co/oak",
        booking_mode: "Inquiry form",
      },
    });
    expect(missing).toEqual([]);
    expect(settings.url).toBe("https://www.hillstays.com");
    expect(settings.homes).toEqual([
      { name: "Oak", guidebook: "https://g.co/oak" },
      { name: "Pine", guidebook: null },
    ]);
    expect(settings.modules.booking).toBe("inquiry");
  });
  it("names what is missing instead of guessing", () => {
    expect(answersToSettings({ profile: "client", values: {} }).missing).toEqual(["name", "domain", "contact email"]);
  });
});

describe("build-noise mask", () => {
  it("masks server-action ids, which change with the build folder", () => {
    const id = "40a1b2c3d4e5f60718293a4b5c6d7e8f90123456";
    expect(normalize(`{"id":"${id}","bound":null}`)).toBe('{"id":"ACTIONID","bound":null}');
  });
  it("masks per-request tracing tags", () => {
    expect(normalize('<meta name="sentry-trace" content="abc-123-1"/><meta name="baggage" content="sentry-x=1"/>')).toBe(
      '<meta name="sentry-trace" content="~"/><meta name="baggage" content="~"/>',
    );
  });
  it("masks hashed assets and build ids only", () => {
    expect(normalize('<script src="/_next/static/chunks/a1b2.js"></script>"buildId":"xyz" Hello')).toBe(
      '<script src="/_next/static/~"></script>"buildId":"~" Hello',
    );
  });
});

describe("cli", () => {
  it("check passes a good site and fails a drifted copied file", () => {
    const d = mkdtempSync(join(tmpdir(), "sk-"));
    writeFileSync(join(d, "sitekit.json"), JSON.stringify({ profile: "client", name: "X", url: "https://x.com" }));
    expect(run("files", d, "--write").code).toBe(0);
    expect(run("check", d).code).toBe(0);
    writeFileSync(join(d, "renovate.json"), "{}");
    const r = run("check", d);
    expect(r.code).toBe(1);
    expect(r.out).toContain("renovate.json differs");
    writeFileSync(
      join(d, "sitekit.json"),
      JSON.stringify({ profile: "client", name: "X", url: "https://x.com", keepOwnFiles: ["renovate.json"] }),
    );
    expect(run("check", d).code).toBe(0);
  });
  it("check refuses a bad settings file", () => {
    const d = mkdtempSync(join(tmpdir(), "sk-"));
    writeFileSync(join(d, "sitekit.json"), JSON.stringify({ profile: "str", name: "X", url: "https://x.com", otaLinks: true }));
    expect(run("check", d).out).toContain("Airbnb or Vrbo");
  });
  it("facts turns a Guesty listing into sourced facts", () => {
    const d = mkdtempSync(join(tmpdir(), "sk-"));
    writeFileSync(
      join(d, "l.json"),
      JSON.stringify([{ _id: "g1", title: "Oak House", bedrooms: 3, accommodates: 6, address: { city: "Goshen" } }]),
    );
    expect(run("facts", join(d, "l.json"), "--out", join(d, "f.json")).code).toBe(0);
    const f = JSON.parse(readFileSync(join(d, "f.json"), "utf8"));
    expect(f.homes[0].slug).toBe("oak-house");
    expect(f.homes[0].facts.sleeps).toMatchObject({ value: 6, source: { system: "guesty", ref: "listing g1" } });
  });
});
