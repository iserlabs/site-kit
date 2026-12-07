// A picture of the showing form, filled with one SAMPLE request, for the agent's launch kit. Sends nothing:
// the page is opened from the disk and the form is never submitted.
// Writes deliverables/inquiry/form/form-filled.png: the showing section as seen on a 1440 px wide screen,
// 1600 px wide (the size the agent email uses).
// Usage: node tools/form_shot.mjs
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = ROOT + 'deliverables/inquiry/form/';
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || `${process.env.HOME}/.claude/bin/chrome-headless` });
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1600 / 1440, reducedMotion: 'reduce' });
const p = await ctx.newPage();
await p.goto('file://' + ROOT + 'site/index.html', { waitUntil: 'load' });
await p.evaluate(() => document.fonts.ready);
const f = p.locator('form.askf');
const s = f.locator('xpath=ancestor::section[1]');
await s.scrollIntoViewIfNeeded();
await s.evaluate((el) => el.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')));
await f.locator('[name="name"]').fill('Jordan Avery');
await f.locator('[name="email"]').fill('jordan.avery@example.com');
await f.locator('[name="phone"]').fill('914-555-0142');
await f.locator('[name="times"]').fill('Saturday morning or weekday evenings after 6');
await f.locator('[name="agent"][value="yes"]').check();
const agentName = f.locator('[name="agentName"]');
if (await agentName.isVisible()) await agentName.fill('Pat Lee');
await f.locator('[name="message"]').fill('We would like to see the house this weekend if a time is open.');
await p.waitForTimeout(300);
await s.screenshot({ path: OUT + 'form-filled.png' });
console.log('form-filled.png written');
await b.close();
