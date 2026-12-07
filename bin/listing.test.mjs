import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSchema } from "../intake/lib/markup.js";
import { mergeConfig } from "../intake/lib/merge.js";
import { INTAKE_SETS } from "../src/intake/profiles.mjs";
import { answersToSettings } from "./answers.mjs";

const CLI = new URL("./site-kit.mjs", import.meta.url).pathname;
const run = (...args) => runIn(process.env.TZ, ...args);
const runIn = (tz, ...args) => {
  try {
    const env = tz ? { ...process.env, TZ: tz } : process.env;
    return { code: 0, out: execFileSync("node", [CLI, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env }) };
  } catch (e) {
    return { code: e.status, out: String(e.stdout) };
  }
};
const q = (name) => JSON.parse(readFileSync(new URL(`../src/intake/questions/${name}.json`, import.meta.url), "utf8"));
const read = (p) => JSON.parse(readFileSync(p, "utf8"));

// Fake listing answers: no real address, agent or client data.
const VALUES = {
  biz_name: "12 Elm St",
  one_line: "A brick house on a quiet street.",
  listing_kind: "For sale",
  town: "Riverton",
  state: "NY",
  zip: "10000",
  price: "$900,000",
  price_as_of: "December 6, 2026",
  agent_name: "Sam Example",
  brokerage: "Example Realty",
  contact_email: "sam@example.com",
  photographer: "Pat Lens",
  photo_license: "Yes, confirmed in writing",
  domain: "12elmst.example",
};

function scaffold(values = VALUES, tz = undefined) {
  const root = mkdtempSync(join(tmpdir(), "sk-listing-"));
  const dir = join(root, "site");
  const answers = join(root, "answers.json");
  writeFileSync(answers, JSON.stringify({ profile: "listing", variant: "listing", values }));
  return { dir, made: runIn(tz, "new", dir, "--answers", answers) };
}

function files(dir) {
  const out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else out.push(p);
  }
  return out;
}

describe("listing intake", () => {
  const names = buildSchema(mergeConfig(q("_base"), q("listing"), {}))
    .flatMap((s) => s.fields)
    .map((f) => f.name);
  it("is a profile on the picker, asked first like the others", () => {
    expect(INTAKE_SETS.listing.variants).toEqual(["listing"]);
  });
  it("asks the listing's facts, the photographer and the photo license", () => {
    for (const need of [
      "biz_name",
      "town",
      "state",
      "price",
      "price_as_of",
      "agent_name",
      "brokerage",
      "contact_email",
      "photographer",
      "photo_license",
      "domain",
    ])
      expect(names, need).toContain(need);
  });
  it("names what is missing and never fills it in", () => {
    const { missing, listing } = answersToSettings({ profile: "listing", values: { ...VALUES, brokerage: "", photo_license: "" } });
    expect(missing).toEqual(["brokerage", "photo license answer"]);
    expect(listing.facts.broker).toEqual({ value: null, source: "unknown: not answered in the intake" });
  });
});

describe("new site from the listing template", () => {
  const { dir, made } = scaffold();
  it("is written, with no Next.js pieces", () => {
    expect(made.code).toBe(0);
    for (const f of ["listing.json", "sitekit.json", "vercel.json", "api/inquire.js", "tools/build.sh", "tools/page.py", ".gitignore"])
      expect(existsSync(join(dir, f)), f).toBe(true);
    expect(existsSync(join(dir, "next.config.ts"))).toBe(false);
  });
  it("fills listing.json from the answers, each fact with its source, the rest a labeled unknown", () => {
    const l = read(join(dir, "listing.json"));
    expect(l.facts.name).toMatchObject({ value: "12 Elm St", source: "intake form" });
    expect(l.facts.price).toMatchObject({ value: "$900,000", number: 900000 });
    expect(l.facts.place.value).toBe("Riverton, New York 10000");
    expect(l.facts.broker.value).toBe("Example Realty");
    expect(l.facts.tax).toMatchObject({ value: null, label: "property tax" });
    expect(l.facts.tax.source).toMatch(/^unknown/);
    expect(l.site).toMatchObject({ domain: "12elmst.example", asOf: { text: "December 6, 2026", iso: "2026-12-06" } });
    expect(l.legal.fairHousingUrl).toBe("https://dos.ny.gov/fair-housing-notice");
    expect(l.photographer).toMatchObject({ name: "Pat Lens", licenseConfirmed: true });
    expect(l.inquiry).toMatchObject({ sendingApproved: false, approvedBy: null, from: "showings@12elmst.example" });
    expect(l.launch.indexable).toBe(false);
  });
  it.each(["Pacific/Kiritimati", "America/Los_Angeles", "UTC"])("keeps the price date as written on a machine in %s", (tz) => {
    for (const asOf of ["December 6, 2026", "2026-12-06"]) {
      const s = scaffold({ ...VALUES, price_as_of: asOf }, tz);
      expect(read(join(s.dir, "listing.json")).site.asOf.iso).toBe("2026-12-06");
    }
  });
  it("leaves no placeholder token and no Google Fonts in any text file", () => {
    for (const p of files(dir).filter((f) => /\.(py|mjs|js|json|sh|css|md|txt)$|\.gitignore$/.test(f))) {
      const text = readFileSync(p, "utf8");
      expect(text.match(/__[A-Z][A-Z_]*__/g), p).toBeNull();
      expect(text, p).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
    }
  });
  it("passes check and listing-check before anything is built", () => {
    const c = run("check", dir);
    expect(c.out).not.toContain("FAIL");
    const lc = run("listing-check", dir);
    expect(lc.out).not.toContain("FAIL");
    expect(lc.out).toContain("todo  site/index.html not built yet");
    expect(lc.code).toBe(0);
  });
  it("fills copy from the facts, and an unknown fact reads as one (Python loader)", () => {
    const py = spawnSync(
      "python3",
      ["-I", "-c", "import sys; sys.path.insert(0, 'tools'); import listing as L; print(L.fill('{name} | {price} | {tax}')); print(L.URL)"],
      { cwd: dir, encoding: "utf8" },
    );
    if (py.error) return; // no Python on this machine: the CLI checks above still ran
    expect(py.stderr).toBe("");
    expect(py.stdout.split("\n")[0]).toBe("12 Elm St | $900,000 | Unknown: property tax");
    expect(py.stdout.split("\n")[1]).toBe("https://12elmst.example");
  });
});

describe("listing-check on bad folders", () => {
  const bad = (edit) => {
    const { dir } = scaffold();
    edit(dir);
    return run("listing-check", dir);
  };
  const editJson = (p, f) => {
    const j = read(p);
    f(j);
    writeFileSync(p, JSON.stringify(j));
  };
  it("fails a fact with no source", () => {
    const r = bad((d) => editJson(join(d, "listing.json"), (l) => delete l.facts.price.source));
    expect(r.code).toBe(1);
    expect(r.out).toContain('FAIL facts: fact "price" has no source');
  });
  it("fails sending switched on without who approved it", () => {
    const r = bad((d) => editJson(join(d, "listing.json"), (l) => (l.inquiry.sendingApproved = true)));
    expect(r.out).toContain("FAIL switches: inquiry.sendingApproved is on without approvedBy");
  });
  it("fails a removed noindex header before launch", () => {
    const r = bad((d) =>
      editJson(join(d, "vercel.json"), (v) => {
        v.headers[3].headers = v.headers[3].headers.filter((h) => h.key !== "X-Robots-Tag");
      }),
    );
    expect(r.out).toContain("FAIL vercel.json: vercel.json: not launched, so every page needs X-Robots-Tag noindex");
  });
  it("fails an inquiry route with the sending gate taken out", () => {
    const r = bad((d) => {
      const p = join(d, "api/inquire.js");
      writeFileSync(p, readFileSync(p, "utf8").replaceAll("LISTING.sendingApproved === true", "true"));
    });
    expect(r.out).toContain("FAIL showing form route: api/inquire.js has lost its sending gate");
  });
  it("fails a built page with no Fair Housing link, no brokerage and a Google font", () => {
    const r = bad((d) => {
      execFileSync("mkdir", ["-p", join(d, "site")]);
      writeFileSync(
        join(d, "site/index.html"),
        '<html><head><meta name="robots" content="noindex"><link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet"></head><body>Sam Example<form action="/api/inquire"></form></body></html>',
      );
    });
    expect(r.out).toContain("FAIL site/index.html: no Fair Housing notice link on the page");
    expect(r.out).toContain("FAIL site/index.html: the brokerage (Example Realty) is not named next to the agent (Sam Example)");
    expect(r.out).toContain("FAIL site/index.html: the page loads Google Fonts");
  });
});
