// Pictures of the agent email for checking and for the launch kit (tools/kit.py reads previews/*375*.png,
// sorted, so launch-email-375-light.png must stay first in that order).
// Light mode, twice the pixel density, after fonts and photos load. The two email photos are not hosted
// yet, so their <site>/mail/kit/ URLs are answered from img/ here; the fonts load live.
// Also renders a Gmail paste simulation: <style> removed, web fonts refused (Georgia and Arial show).
// Usage: node deliverables/letterhead/shot.mjs
import { chromium } from 'playwright-core';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const R = JSON.parse(readFileSync(join(HERE, '..', '_resolved.json'), 'utf8'));
const KIT = `${R.site}/mail/kit/`;
const SHOTS = [
  ['launch-email.html', 375, 'launch-email-375-light.png', false],
  ['launch-email.html', 600, 'launch-email-600-light.png', false],
  ['launch-email.html', 375, 'launch-email-paste-375.png', true],
  ['letterhead-template.html', 375, 'template-375-light.png', false],
];

const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || process.env.HOME + '/.claude/bin/chrome-headless' });
let bad = 0;
try {
  for (const [file, width, out, paste] of SHOTS) {
    const ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 2, colorScheme: 'light' });
    const p = await ctx.newPage();
    const failed = [];
    await p.route(KIT + '*', (r) => {
      const f = join(HERE, 'img', r.request().url().slice(KIT.length));
      if (!existsSync(f)) return r.fulfill({ status: 404 });
      return r.fulfill({ status: 200, contentType: 'image/jpeg', body: readFileSync(f) });
    });
    if (paste) await p.route('**/fonts/**', (r) => r.abort());
    p.on('requestfailed', (r) => { if (!(paste && r.url().includes('/fonts/'))) failed.push(r.url()); });
    p.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    let src = readFileSync(join(HERE, file), 'utf8');
    if (paste) src = src.replace(/<style>[\s\S]*?<\/style>/, '').replace(/ class="[^"]*"/g, '');
    await p.setContent(src, { waitUntil: 'networkidle' });
    await p.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
    });
    const fonts = await p.evaluate(() => [...new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family))]);
    const broken = await p.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src));
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const okFonts = paste ? fonts.length === 0 : fonts.length === 2;
    if (failed.length || broken.length || !okFonts || overflow > 0) {
      bad++;
      console.error('not clean', out, { failed, broken, fonts, overflow });
    }
    await p.screenshot({ path: join(HERE, 'previews', out), fullPage: true });
    console.log('ok', out, `${width}px`, 'fonts:', fonts.join(', ') || 'fallback only', 'overflow:', overflow);
    await ctx.close();
  }
} finally {
  await b.close();
}
process.exit(bad ? 1 : 0);
