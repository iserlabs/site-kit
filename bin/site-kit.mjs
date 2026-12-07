#!/usr/bin/env node
/**
 * site-kit: the kit's tool. Commands, each run against one site folder or two running copies.
 *
 *   check [dir]                       settings file, managed files, STR facts file
 *   files [dir] [--write]             compare (or write) the files every site used to copy by hand
 *   answers <answers.json> [--out f]  intake answers -> sitekit.json (names what is missing)
 *   new <dir> --answers <answers.json> | --profile p --name n --url u
 *                                     a new site from its profile (templates/_shared + templates/<profile>), settings filled
 *   facts <guesty-listings.json> --out <facts.json> [--slugs a,b]
 *                                     Guesty listing export (read only) -> sourced facts file
 *   prove --before <origin> --after <origin> [--routes /a,/b]
 *                                     every page, robots, sitemap, llms byte for byte (build ids masked)
 *   leaks <origin> --routes /a,/b     no declared secret (SITE_KIT_SECRETS) on any public page
 *   tool-check [dir] [--origin <url>] an internal tool: noindex everywhere, "as of" line, phone width, its JindoBox job
 */
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { answersToSettings } from "./answers.mjs";
import { MANAGED, normalize } from "./lib.mjs";
import "./register.mjs";

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
// The kit's TypeScript is loaded only by the commands that read it.
const settingsModule = () => import("../src/settings/index.ts");
const strModule = () => import("../src/str/index.ts");
const toolModule = () => import("../src/tool/index.ts");

let parsed;
try {
  parsed = parseArgs({
    args: process.argv.slice(2),
    allowPositionals: true,
    options: {
      write: { type: "boolean" },
      out: { type: "string" },
      answers: { type: "string" },
      profile: { type: "string" },
      name: { type: "string" },
      url: { type: "string" },
      before: { type: "string" },
      after: { type: "string" },
      routes: { type: "string" },
      slugs: { type: "string" },
      origin: { type: "string" },
    },
  });
} catch (e) {
  console.error(`site-kit: ${e.message}`);
  process.exit(1);
}
const [cmd, ...rest] = parsed.positionals;
const flags = parsed.values;
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const kitVersion = readJson(join(KIT, "package.json")).version;
let failed = false;
const say = (s) => console.log(s);
const bad = (s) => {
  failed = true;
  console.log(`FAIL ${s}`);
};

function filesCmd(dir, write) {
  const settings = existsSync(join(dir, "sitekit.json")) ? readJson(join(dir, "sitekit.json")) : {};
  const kept = new Set(settings.keepOwnFiles ?? []);
  for (const m of MANAGED) {
    const want = readFileSync(join(KIT, m.kit), "utf8");
    const path = join(dir, m.site);
    const have = existsSync(path) ? readFileSync(path, "utf8") : null;
    if (have === want) say(`same  ${m.site}`);
    else if (kept.has(m.site)) say(`kept  ${m.site} (site keeps its own copy; differs from the kit)`);
    else if (write) {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, want);
      say(`wrote ${m.site}`);
    } else bad(`${m.site} ${have === null ? "missing" : "differs from the kit"} (run files --write, or list it in keepOwnFiles)`);
  }
}

async function checkCmd(dir) {
  const { checkSettings, defineSite } = await settingsModule();
  const p = join(dir, "sitekit.json");
  if (!existsSync(p)) return bad(`no sitekit.json in ${dir}`);
  const raw = readJson(p);
  const errs = checkSettings(raw);
  if (errs.length) for (const e of errs) bad(`settings: ${e}`);
  else {
    const s = defineSite(raw);
    say(`ok    settings: ${s.name}, profile ${s.profile}, kit ${s.kit}, updates ${s.kitUpdates}`);
  }
  filesCmd(dir, false);
  if (raw.profile === "str" && raw.facts?.file) {
    const { checkFacts } = await strModule();
    const fp = join(dir, raw.facts.file);
    if (!existsSync(fp)) bad(`facts file ${raw.facts.file} missing`);
    else {
      const ferrs = checkFacts(readJson(fp));
      if (ferrs.length) for (const e of ferrs) bad(`facts: ${e}`);
      else say(`ok    facts: ${raw.facts.file}`);
    }
  }
}

async function writeSettings(dir, settings) {
  const { checkSettings } = await settingsModule();
  // A new site stays closed to every crawler until its launch switch is set (SITE_INDEXABLE=1).
  // An internal tool is closed for good (vercel.json header + page tag), so it gets no launch switch.
  const s =
    settings.profile === "tool"
      ? { kit: kitVersion, ...settings }
      : { kit: kitVersion, ...settings, seo: { indexableEnv: "SITE_INDEXABLE", ...settings.seo } };
  if (s.profile === "str") s.facts = { source: "guesty", refresh: "on-request", file: "src/content/facts.json", ...s.facts };
  const errs = checkSettings(s);
  if (errs.length) throw new Error(errs.join("; "));
  writeFileSync(join(dir, "sitekit.json"), `${JSON.stringify(s, null, 2)}\n`);
}

const TEXT = /\.(tsx?|mjs|js|json|css|md|txt|ya?ml|sh)$/;
async function newCmd(dir) {
  let settings;
  let missing = [];
  if (flags.answers) ({ settings, missing } = answersToSettings(readJson(flags.answers)));
  else {
    settings = { profile: flags.profile, name: flags.name, url: flags.url };
    const lacking = ["profile", "name", "url"].filter((k) => !flags[k]);
    if (lacking.length) return bad(`new needs --${lacking.join(", --")} (or --answers <file>)`);
  }
  const tpl = join(KIT, "templates", settings.profile ?? "");
  if (!settings.profile || !existsSync(tpl)) return bad(`no template for profile "${settings.profile}"`);
  if (missing.length) return bad(`answers are missing: ${missing.join(", ")} (ask only for these)`);
  if (existsSync(dir) && readdirSync(dir).length) return bad(`${dir} is not empty`);
  // Pieces every profile shares live in templates/_shared; the profile's own files go over them.
  // An internal tool is a static page, so it takes none of the website pieces.
  if (settings.profile !== "tool" && existsSync(join(KIT, "templates", "_shared")))
    cpSync(join(KIT, "templates", "_shared"), dir, { recursive: true });
  cpSync(tpl, dir, { recursive: true });
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const slug = new URL(settings.url).hostname
    .replace(/^www\./, "")
    .replace(/\.vercel\.app$/, "")
    .replace(/\./g, "-");
  const fill = (s) =>
    s
      .replaceAll("__SITE_NAME__", settings.name)
      .replaceAll("__SITE_URL__", settings.url)
      .replaceAll("__SITE_SLUG__", slug)
      .replaceAll("__KIT_VERSION__", kitVersion)
      .replaceAll("__TODAY__", today);
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      // npm leaves .gitignore and .npmrc out of a package, so the templates carry them as _gitignore and _npmrc.
      if (f === "_gitignore" || f === "_npmrc") {
        renameSync(p, join(d, f.replace("_", ".")));
        continue;
      }
      if (statSync(p).isDirectory()) walk(p);
      else if (TEXT.test(f)) writeFileSync(p, fill(readFileSync(p, "utf8")));
    }
  };
  walk(dir);
  await writeSettings(dir, settings);
  filesCmd(dir, true);
  say(`new   ${settings.name} (${settings.profile}) in ${dir}`);
}

/** Guesty listing JSON (what propertiesGet / propertiesList return) -> sourced facts. Read only. */
const GUESTY_FACTS = {
  bedrooms: (l) => l.bedrooms,
  bathrooms: (l) => l.bathrooms,
  beds: (l) => l.beds,
  sleeps: (l) => l.accommodates,
  city: (l) => l.address?.city,
  state: (l) => l.address?.state,
  propertyType: (l) => l.propertyType,
  checkInTime: (l) => l.defaultCheckInTime,
  checkOutTime: (l) => l.defaultCheckOutTime,
  amenities: (l) => l.amenities,
  minNights: (l) => l.terms?.minNights,
};
async function factsCmd(src, out) {
  const { checkFacts } = await strModule();
  const raw = readJson(src);
  const listings = Array.isArray(raw) ? raw : (raw.results ?? [raw]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
  const slugs = flags.slugs ? flags.slugs.split(",") : [];
  const homes = listings.map((l, i) => {
    const facts = {};
    for (const [k, get] of Object.entries(GUESTY_FACTS)) {
      const v = get(l);
      if (v !== undefined && v !== null && v !== "")
        facts[k] = { value: v, source: { system: "guesty", ref: `listing ${l._id}`, readOn: today } };
    }
    const name = l.title ?? l.nickname ?? `home ${i + 1}`;
    return {
      slug:
        slugs[i] ??
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
      name,
      guestyId: l._id,
      facts,
    };
  });
  const file = { readOn: today, homes };
  const errs = checkFacts(file);
  if (errs.length) for (const e of errs) bad(`facts: ${e}`);
  writeFileSync(out, `${JSON.stringify(file, null, 2)}\n`);
  say(`facts ${homes.length} homes -> ${out}`);
}

async function get(origin, path) {
  const r = await fetch(origin + path, { redirect: "manual" });
  return { status: r.status, body: normalize(await r.text()) };
}

async function proveCmd(before, after) {
  let routes = flags.routes ? flags.routes.split(",") : null;
  if (!routes) {
    const sm = await (await fetch(`${before}/sitemap.xml`)).text();
    routes = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  }
  const all = [...new Set(["/robots.txt", "/sitemap.xml", "/llms.txt", ...routes])];
  let same = 0;
  for (const path of all) {
    const [a, b] = await Promise.all([get(before, path), get(after, path)]);
    if (a.status === b.status && a.body === b.body) {
      same++;
      continue;
    }
    let i = 0;
    while (i < a.body.length && a.body[i] === b.body[i]) i++;
    bad(
      `${path} differs (status ${a.status} vs ${b.status}) at char ${i}: before "${a.body.slice(i, i + 80)}" after "${b.body.slice(i, i + 80)}"`,
    );
  }
  say(`prove ${same} of ${all.length} identical`);
}

async function leaksCmd(origin) {
  const secrets = (process.env.SITE_KIT_SECRETS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const routes = (flags.routes ?? "/").split(",");
  if (!secrets.length) return say("leaks no secrets declared (set SITE_KIT_SECRETS); nothing checked");
  for (const r of routes) {
    const html = await (await fetch(origin + r)).text();
    for (const s of secrets) if (html.includes(s)) bad(`a declared secret appears on ${r}`);
  }
  say(`leaks ${routes.length} routes checked against ${secrets.length} secrets`);
}

async function toolCheckCmd(dir) {
  const tool = await toolModule();
  const vp = join(dir, "vercel.json");
  if (!existsSync(vp)) bad("vercel.json missing");
  else for (const e of tool.checkToolVercel(readJson(vp))) bad(e);
  const out = join(dir, existsSync(vp) ? (readJson(vp).outputDirectory ?? "public") : "public");
  const pages = existsSync(out) ? readdirSync(out, { recursive: true }).filter((f) => String(f).endsWith(".html")) : [];
  if (!pages.length) bad(`no built page in ${out} (run the build first)`);
  for (const f of pages) {
    const html = readFileSync(join(out, String(f)), "utf8");
    const errs = tool.checkToolPage(html);
    if (errs.length) for (const e of errs) bad(`${f}: ${e}`);
    else say(`ok    ${f}`);
    for (const h of tool.phoneHints(html)) say(`hint  ${f}: ${h} (a browser at 390 wide decides)`);
  }
  const jp = join(dir, "job.json");
  if (!existsSync(jp)) bad("job.json missing (the JindoBox schedule)");
  else {
    const job = readJson(jp);
    const errs = tool.checkToolJob(job);
    if (errs.length) for (const e of errs) bad(e);
    else say(`ok    job: ${tool.installLine(job)}`);
  }
  const origin = flags.origin;
  if (origin) {
    const r = await fetch(origin, { redirect: "follow" });
    const header = r.headers.get("x-robots-tag") ?? "";
    if (!/noindex/i.test(header)) bad(`live ${origin} sends no X-Robots-Tag noindex header`);
    const html = await r.text();
    const errs = tool.checkToolPage(html);
    if (errs.length) for (const e of errs) bad(`live ${origin}: ${e}`);
    else say(`ok    live ${origin} (status ${r.status}, X-Robots-Tag "${header}")`);
    for (const h of tool.phoneHints(html)) say(`hint  live ${origin}: ${h} (a browser at 390 wide decides)`);
  }
}

const arg = rest[0];
const dir = () => resolve(arg ?? ".");
const need = (what) => {
  if (!arg) bad(`${cmd} needs ${what}`);
  return arg;
};
switch (cmd) {
  case "check":
    await checkCmd(dir());
    break;
  case "files":
    filesCmd(dir(), flags.write === true);
    break;
  case "answers": {
    if (!need("an answers file")) break;
    const { settings, missing } = answersToSettings(readJson(arg));
    if (flags.out) writeFileSync(flags.out, `${JSON.stringify({ kit: kitVersion, ...settings }, null, 2)}\n`);
    else say(JSON.stringify(settings, null, 2));
    if (missing.length) bad(`missing: ${missing.join(", ")}`);
    break;
  }
  case "new":
    if (need("a folder to make the site in")) await newCmd(dir());
    break;
  case "facts":
    if (!need("a Guesty listings file")) break;
    if (!flags.out) bad("facts needs --out <facts.json>");
    else await factsCmd(arg, flags.out);
    break;
  case "prove":
    if (!flags.before || !flags.after) bad("prove needs --before <origin> and --after <origin>");
    else await proveCmd(flags.before, flags.after);
    break;
  case "tool-check":
    await toolCheckCmd(dir());
    break;
  case "leaks":
    if (need("the site's address")) await leaksCmd(arg);
    break;
  default:
    say(readFileSync(fileURLToPath(import.meta.url), "utf8").split("*/")[0]);
    process.exitCode = cmd ? 1 : 0;
}
if (failed) process.exitCode = 1;
