import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { answersToSettings } from "./answers.mjs";
import { normalize } from "./prove-mask.mjs";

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
  it("runs from a copy of the kit in a folder with any name", () => {
    const root = mkdtempSync(join(tmpdir(), "sk-"));
    const kit = join(root, "not-the-usual-name");
    mkdirSync(kit);
    const here = new URL("..", import.meta.url).pathname;
    for (const part of ["bin", "src", "files", "package.json"]) cpSync(join(here, part), join(kit, part), { recursive: true });
    const site = join(root, "site");
    mkdirSync(site);
    writeFileSync(join(site, "sitekit.json"), JSON.stringify({ profile: "client", name: "X", url: "https://x.com" }));
    const cli = join(kit, "bin/site-kit.mjs");
    expect(execFileSync("node", [cli, "files", site, "--write"], { encoding: "utf8" })).toContain("wrote renovate.json");
    expect(execFileSync("node", [cli, "check", site], { encoding: "utf8" })).toContain("ok    settings");
  });
  it("runs without printing Node's type-stripping warning", () => {
    const d = mkdtempSync(join(tmpdir(), "sk-"));
    writeFileSync(join(d, "sitekit.json"), JSON.stringify({ profile: "client", name: "X", url: "https://x.com" }));
    const r = spawnSync("node", [CLI, "check", d], { encoding: "utf8" });
    expect(r.stderr).not.toMatch(/ExperimentalWarning|stripTypeScriptTypes/);
  });
  it("reads --write wherever it stands, and --out needs its value", () => {
    const d = mkdtempSync(join(tmpdir(), "sk-"));
    writeFileSync(join(d, "sitekit.json"), JSON.stringify({ profile: "client", name: "X", url: "https://x.com" }));
    expect(run("files", "--write", d).code).toBe(0);
    expect(readFileSync(join(d, "renovate.json"), "utf8")).toContain("{");
    const noValue = spawnSync("node", [CLI, "answers", join(d, "sitekit.json"), "--out"], { encoding: "utf8" });
    expect(noValue.status).toBe(1);
    expect(noValue.stderr).toContain("--out");
  });
  it("new --profile tool without --url says what is missing", () => {
    const d = mkdtempSync(join(tmpdir(), "sk-"));
    const r = run("new", join(d, "t"), "--profile", "tool", "--name", "T");
    expect(r.code).toBe(1);
    expect(r.out).toContain("new needs --url");
  });
  it("leaks with no declared secrets fails instead of passing on nothing", () => {
    const r = spawnSync("node", [CLI, "leaks", "http://localhost:1"], { encoding: "utf8", env: { ...process.env, SITE_KIT_SECRETS: "" } });
    expect(r.status).toBe(1);
    expect(r.stdout).toContain("nothing was checked");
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
