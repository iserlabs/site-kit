// Renders the showing-form emails (api/_mail.js) with one SAMPLE request, for review only. Sends nothing.
// Writes deliverables/inquiry/{receipt,alert}.html and previews at 600 and 390, twice the pixel density,
// plus a Gmail-style pass with <style> removed and web fonts refused.
// Usage: node tools/inquiry_preview.mjs
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { receipt, alert } = require('../api/_mail.js');
const OUT = new URL('../deliverables/inquiry/', import.meta.url).pathname;
import { mkdirSync } from 'node:fs';
mkdirSync(OUT + 'previews', { recursive: true });
const sample = { name: 'Jordan Avery', email: 'jordan.avery@example.com', phone: '914-555-0142',
  times: 'Saturday morning or weekday evenings after 6', agent: 'no', agentName: '',
  message: 'We are relocating this spring and would like to see the house.',
  via: 'sign', at: new Date('2026-12-06T15:42:00-05:00') };
const mails = { receipt: receipt(sample), alert: alert(sample) };
for (const [k, m] of Object.entries(mails)) { writeFileSync(OUT + k + '.html', m.html); writeFileSync(OUT + k + '.txt', 'Subject: ' + m.subject + '\n\n' + m.text); }
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || process.env.HOME + '/.claude/bin/chrome-headless' });
let bad = 0;
for (const k of Object.keys(mails)) for (const [w, paste] of [[600, false], [390, false], [390, true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' });
  const p = await ctx.newPage();
  if (paste) await p.route('**/fonts/**', (r) => r.abort());
  let src = mails[k].html; if (paste) src = src.replace(/<style>[\s\S]*?<\/style>/, '');
  await p.setContent(src, { waitUntil: 'networkidle' });
  await p.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))); });
  const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (over > 0) { bad++; console.log(`SIDEWAYS ${k} ${w}: ${over}px`); }
  const name = `${k}-${w}${paste ? '-gmail' : ''}.png`;
  await p.screenshot({ path: OUT + 'previews/' + name, fullPage: true });
  console.log('shot', name);
  await ctx.close();
}
await b.close();
console.log(bad ? `inquiry previews: ${bad} sideways` : 'inquiry previews: ok, no sideways scroll');
