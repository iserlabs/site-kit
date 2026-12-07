import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isBinary, TOKENS } from "./fill.mjs";

const CLI = new URL("./site-kit.mjs", import.meta.url).pathname;
const run = (...args) => {
  try {
    return { code: 0, out: execFileSync("node", [CLI, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }) };
  } catch (e) {
    return { code: e.status, out: String(e.stdout) };
  }
};

const ANSWERS = {
  client: { biz_name: "Wheel House", domain: "wheelhouse.example", contact_email: "hi@wheelhouse.example" },
  str: {
    biz_name: "Hill Stays",
    domain: "hillstays.example",
    contact_email: "hi@hillstays.example",
    homes: "Oak\nPine",
    areas: "Riverton",
  },
  community: { biz_name: "Quiet Door", domain: "quietdoor.example", contact_email: "hi@quietdoor.example" },
};

function textFiles(dir) {
  const out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...textFiles(p));
    else if (!isBinary(f)) out.push(p);
  }
  return out;
}

describe.each(Object.keys(ANSWERS))("new site from the %s template", (profile) => {
  const root = mkdtempSync(join(tmpdir(), "sk-new-"));
  const dir = join(root, "site");
  const answers = join(root, "answers.json");
  writeFileSync(answers, JSON.stringify({ profile, variant: profile === "client" ? "professional" : profile, values: ANSWERS[profile] }));
  const made = run("new", dir, "--answers", answers);

  it("is written", () => {
    expect(made.code).toBe(0);
    expect(existsSync(join(dir, "sitekit.json"))).toBe(true);
  });
  it("passes check", () => {
    const r = run("check", dir);
    expect(r.out).not.toContain("FAIL");
    expect(r.code).toBe(0);
  });
  it("carries the managed files and the shared plumbing", () => {
    for (const f of [
      "scripts/ci/vercel-ignore.sh",
      "scripts/protect.sh",
      "renovate.json",
      ".gitignore",
      ".npmrc",
      ".github/workflows/ci.yml",
      "src/app/robots.ts",
      "src/app/llms.txt/route.ts",
      "src/app/sitemap.ts",
      "src/app/api/inquiry/route.ts",
      "src/app/fonts/OFL.txt",
    ])
      expect(existsSync(join(dir, f)), f).toBe(true);
    expect(JSON.parse(readFileSync(join(dir, "vercel.json"), "utf8")).ignoreCommand).toBe("bash scripts/ci/vercel-ignore.sh");
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    const kitVersion = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
    expect(pkg.dependencies["@iserlabs/site-kit"]).toBe(`github:iserlabs/site-kit#v${kitVersion}`);
  });
  it("leaves no placeholder token and no Google Fonts", () => {
    for (const p of textFiles(dir)) {
      const text = readFileSync(p, "utf8");
      expect(text.match(/__[A-Z][A-Z_]*__/g), p).toBeNull();
      for (const token of TOKENS) expect(text, p).not.toContain(token);
      expect(text, p).not.toMatch(/fonts\.(googleapis|gstatic)\.com/);
    }
  });
  it("starts closed to crawlers until launch", () => {
    expect(JSON.parse(readFileSync(join(dir, "sitekit.json"), "utf8")).seo.indexableEnv).toBe("SITE_INDEXABLE");
  });
});

describe("new site from the tool template", () => {
  const root = mkdtempSync(join(tmpdir(), "sk-tool-"));
  const dir = join(root, "site");
  const made = run("new", dir, "--profile", "tool", "--name", "Run Sheet", "--url", "https://run-sheet.example.com");

  it("is written with the managed files a tool takes, and no CI file", () => {
    expect(made.code).toBe(0);
    for (const f of ["sitekit.json", "scripts/ci/vercel-ignore.sh", "renovate.json", "vercel.json", "job.json"])
      expect(existsSync(join(dir, f)), f).toBe(true);
    expect(existsSync(join(dir, ".github"))).toBe(false);
    expect(JSON.parse(readFileSync(join(dir, "sitekit.json"), "utf8")).seo).toBeUndefined();
  });
  it("leaves no placeholder token", () => {
    for (const p of textFiles(dir)) expect(readFileSync(p, "utf8").match(/__[A-Z][A-Z_]*__/g), p).toBeNull();
  });
  it("builds its page and then passes tool-check", () => {
    expect(run("tool-check", dir).code).toBe(1);
    mkdirSync(join(dir, "node_modules/@iserlabs"), { recursive: true });
    symlinkSync(new URL("..", import.meta.url).pathname, join(dir, "node_modules/@iserlabs/site-kit"));
    execFileSync("node", ["--import", "@iserlabs/site-kit/register", "build.mjs"], { cwd: dir, stdio: "ignore" });
    const r = run("tool-check", dir);
    expect(r.out).not.toContain("FAIL");
    expect(r.code).toBe(0);
    expect(readFileSync(join(dir, "public/index.html"), "utf8")).toMatch(/as of \d+:\d\d [AP]M ET/);
  });
});

describe("a page asked for with no starter page", () => {
  it("is named by new and by check, never skipped quietly", () => {
    const root = mkdtempSync(join(tmpdir(), "sk-pages-"));
    const dir = join(root, "site");
    const answers = join(root, "answers.json");
    writeFileSync(
      answers,
      JSON.stringify({ profile: "client", variant: "restaurant", values: { ...ANSWERS.client, pages: ["Home", "Menu", "Contact"] } }),
    );
    expect(run("new", dir, "--answers", answers).out).toContain("no starter page for Menu: build it on the board");
    const checked = run("check", dir);
    expect(checked.out).toContain("no starter page for Menu");
    expect(checked.out).not.toContain("no starter page for Contact");
    expect(checked.code).toBe(0);
  });
});
