/**
 * Internal tools (kit profile "tool"): one small static page per tool, for Jake or the team.
 * Jake 12/6 (memory kit-rulings-internal-tools-2026-12-06): always its own small site, built for desktop
 * and readable at phone width, a snapshot rebuilt on a JindoBox timer with an "as of" line, no password,
 * an unguessable link closed to every crawler.
 */

export const TOOL_TZ = "America/New_York";
export const PHONE_WIDTH = 390;

/** "as of 6:15 AM ET, Sun Dec 6": 12-hour clock, Eastern time, always shown on the page. */
export function asOf(when: Date, tz: string = TOOL_TZ): string {
  const time = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true }).format(when);
  const day = new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" }).format(when);
  const zone = tz === TOOL_TZ ? "ET" : tz;
  return `as of ${time} ${zone}, ${day.replace(",", "")}`;
}

/** The as-of line as HTML, machine-readable for the checker (data-as-of holds the ISO time). */
export function asOfHtml(when: Date, tz: string = TOOL_TZ): string {
  return `<p class="sk-as-of" data-as-of="${when.toISOString()}">${asOf(when, tz)}</p>`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Everything a tool page's <head> needs: phone viewport and the no-crawler tag. */
export function toolHead(title: string): string {
  return [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    '<meta name="robots" content="noindex, nofollow">',
    '<meta name="referrer" content="no-referrer">',
    `<title>${esc(title)}</title>`,
  ].join("\n");
}

/** The vercel.json every tool ships: static output, every path closed to crawlers. */
export const TOOL_VERCEL = {
  ignoreCommand: "bash scripts/ci/vercel-ignore.sh",
  framework: null,
  buildCommand: null,
  installCommand: null,
  outputDirectory: "public",
  cleanUrls: true,
  headers: [{ source: "/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }],
};

/** Problems with a tool's vercel.json: it must close every path to crawlers. */
export function checkToolVercel(cfg: unknown): string[] {
  const c = cfg as { headers?: { source?: string; headers?: { key?: string; value?: string }[] }[] } | null;
  const all = c?.headers?.find((h) => h.source === "/(.*)");
  const tag = all?.headers?.find((h) => h.key?.toLowerCase() === "x-robots-tag");
  return tag && /noindex/i.test(tag.value ?? "") ? [] : ['vercel.json must send "X-Robots-Tag: noindex" on every path ("/(.*)")'];
}

/**
 * Problems with one built tool page, in plain words. Empty = fine. These are hard rules: the phone
 * viewport, the no-crawler tag, the "as of" line, fonts served from the tool itself.
 */
export function checkToolPage(html: string): string[] {
  const errs: string[] = [];
  if (!/<meta[^>]+name=["']viewport["'][^>]+width=device-width/i.test(html)) errs.push("no phone viewport tag (width=device-width)");
  if (!/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html)) errs.push("no robots noindex tag");
  if (!/data-as-of=["'][^"']+["']/.test(html)) errs.push('no "as of" line (an element with data-as-of)');
  if (/fonts\.(googleapis|gstatic)\.com/i.test(html)) errs.push("loads Google Fonts; fonts are served from the tool itself");
  return errs;
}

/**
 * Leads, not failures: wide fixed sizes and tables outside an sk-scroll box can push a page wider than a
 * phone, but a page may wrap them its own way (Usage Lens does, and fits 390). Only a browser at 390 wide
 * decides; phoneFits() is what that browser check runs.
 */
export function phoneHints(html: string): string[] {
  const hints: string[] = [];
  for (const m of html.matchAll(/(?<![-\w])(min-width|width)\s*:\s*(\d+)px/gi)) {
    if (Number(m[2]) > PHONE_WIDTH) hints.push(`fixed ${m[1]} of ${m[2]}px is wider than a ${PHONE_WIDTH}px phone`);
  }
  const tables = (html.match(/<table\b/gi) ?? []).length;
  const scrolling = (html.match(/class=["'][^"']*\bsk-scroll\b[^"']*["'][^>]*>\s*<table\b/gi) ?? []).length;
  if (tables > scrolling) hints.push(`${tables - scrolling} of ${tables} tables are not inside an sk-scroll box`);
  return [...new Set(hints)];
}

/** The browser check at 390 wide: the page's own width must equal the screen's. Pass it what the page reports. */
export function phoneFits(measured: { innerWidth: number; scrollWidth: number }): string[] {
  const { innerWidth, scrollWidth } = measured;
  if (innerWidth > PHONE_WIDTH)
    return [`the page lays out ${innerWidth}px wide on a ${PHONE_WIDTH}px phone (something forces it wider, so the phone shrinks it)`];
  if (scrollWidth > innerWidth) return [`the page scrolls sideways on a ${PHONE_WIDTH}px phone (${scrollWidth}px of content)`];
  return [];
}

/** A JindoBox schedule: the one line that installs it on the box (tools/jindobox/install-job.sh). */
export type ToolJob = { name: string; onCalendar: string; command: string[]; env?: Record<string, string> };

export function checkToolJob(job: ToolJob): string[] {
  const errs: string[] = [];
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(job.name ?? "")) errs.push("job name: lowercase letters, digits and dashes");
  if (!job.onCalendar?.trim()) errs.push("job onCalendar is required (systemd calendar, Eastern time)");
  if (!Array.isArray(job.command) || !job.command.length) errs.push("job command is required");
  for (const k of Object.keys(job.env ?? {}))
    if (/(token|secret|key|password)/i.test(k)) errs.push(`job env ${k} looks like a secret; secrets live on the box, never in the repo`);
  return errs;
}

const sq = (s: string) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, "'\\''")}'`);

export function installLine(job: ToolJob): string {
  const env = Object.entries(job.env ?? {}).flatMap(([k, v]) => ["--env", sq(`${k}=${v}`)]);
  return ["install-job.sh", sq(job.name), sq(job.onCalendar), ...env, "--", ...job.command.map(sq)].join(" ");
}
