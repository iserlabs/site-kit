import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildAnswersFile } from "../intake/lib/answers.js";
import { buildSchema } from "../intake/lib/markup.js";
import { mergeConfig } from "../intake/lib/merge.js";
import { INTAKE_SETS } from "../src/intake/profiles.mjs";
import { answersToSettings } from "./answers.mjs";

const q = (name) => JSON.parse(readFileSync(new URL(`../src/intake/questions/${name}.json`, import.meta.url), "utf8"));
const fieldNames = (variant) =>
  buildSchema(mergeConfig(q("_base"), q(variant), {}))
    .flatMap((s) => s.fields)
    .map((f) => f.name);

describe("intake questions", () => {
  const all = Object.entries(INTAKE_SETS).flatMap(([profile, set]) => set.variants.map((v) => [profile, v]));
  it.each(all)("%s / %s asks what the settings file needs", (_profile, variant) => {
    const names = fieldNames(variant);
    for (const need of ["biz_name", "one_line", "domain", "contact_email"]) expect(names, need).toContain(need);
  });
  it("str asks for homes, and community for the person behind it", () => {
    expect(fieldNames("str")).toContain("homes");
    expect(fieldNames("community")).toContain("teacher");
  });
});

describe("the saved answers file", () => {
  const values = {
    biz_name: "Hill Stays",
    one_line: "Homes near the river.",
    domain: "hillstays.example",
    contact_email: "hi@hillstays.example",
    homes: "Oak\nPine",
    booking_mode: "Inquiry form",
    voice: "   ",
    pages: [],
  };
  const file = buildAnswersFile("str", "str", values);

  it("is shaped { profile, variant, values } and leaves empty answers out", () => {
    expect(Object.keys(file)).toEqual(["profile", "variant", "values"]);
    expect(file.values).not.toHaveProperty("voice");
    expect(file.values).not.toHaveProperty("pages");
  });
  it("is read by answers.mjs with nothing missing", () => {
    const { settings, missing } = answersToSettings(file);
    expect(missing).toEqual([]);
    expect(settings).toMatchObject({ profile: "str", name: "Hill Stays", url: "https://hillstays.example" });
    expect(settings.homes.map((h) => h.name)).toEqual(["Oak", "Pine"]);
  });
  it("is read by the command line from a file on disk", () => {
    const f = join(mkdtempSync(join(tmpdir(), "sk-ans-")), "sitekit-answers.json");
    writeFileSync(f, `${JSON.stringify(file, null, 2)}\n`);
    const out = execFileSync("node", [new URL("./site-kit.mjs", import.meta.url).pathname, "answers", f], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    expect(JSON.parse(out).name).toBe("Hill Stays");
  });
});

describe("the form page", () => {
  it("loads no font or script from Google", () => {
    for (const f of ["index.html", "engine.js", "engine.css"]) {
      expect(readFileSync(new URL(`../intake/${f}`, import.meta.url), "utf8"), f).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
    }
  });
  it("loads its fonts from the template folder, the kit's one copy", () => {
    const css = readFileSync(new URL("../intake/engine.css", import.meta.url), "utf8");
    const urls = [...css.matchAll(/url\("([^"]+\.woff2)"\)/g)].map((m) => m[1]);
    expect(urls).toHaveLength(2);
    for (const u of urls) expect(existsSync(new URL(`../intake/${u}`, import.meta.url)), u).toBe(true);
  });
});
