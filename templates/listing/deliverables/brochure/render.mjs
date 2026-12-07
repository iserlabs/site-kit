// Print a brochure HTML to PDF with the headless shell, and report each photo's placed size and
// effective ppi, text that runs past its page's body, and any footer a photo covers.
// node render.mjs <page.html> <out.pdf> <placement.json>
// Lifted from the first listing build; playwright-core from this repo (pnpm install).
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const [,, html = 'brochure.html', pdf = 'brochure.pdf', place = 'placement.json'] = process.argv;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || `${process.env.HOME}/.claude/bin/chrome-headless` });
const p = await (await b.newContext()).newPage();
await p.goto('file://' + here + html, { waitUntil: 'load' });
await p.emulateMedia({ media: 'print' });
await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(500);
const info = await p.evaluate(() => {
  const photos = [];
  document.querySelectorAll('img.ph').forEach(im => {
    const r = im.getBoundingClientRect(); const pg = im.closest('.page'); const pr = pg.getBoundingClientRect();
    const nw = im.naturalWidth, nh = im.naturalHeight; const bw = r.width / 96, bh = r.height / 96;
    const s = Math.max(bw / nw, bh / nh); // object-fit: cover, inches per source pixel
    // visible part of the figure on the page (what prints)
    const vw = (Math.min(r.right, pr.right) - Math.max(r.left, pr.left)) / 96, vh = (Math.min(r.bottom, pr.bottom) - Math.max(r.top, pr.top)) / 96;
    const edge = r.left <= pr.left + 1 || r.right >= pr.right - 1 || r.top <= pr.top + 1 || r.bottom >= pr.bottom - 1;
    photos.push({ page: pg.id, photo: im.dataset.photo, shown_in: `${vw.toFixed(2)} x ${vh.toFixed(2)}`, bleeds: edge, px: nw + 'x' + nh, ppi: Math.round(1 / s), loaded: im.complete && nw > 0 });
  });
  const problems = [];
  document.querySelectorAll('.page').forEach(pg => {
    const body = pg.querySelector('.body'); if (!body) return;
    const br = body.getBoundingClientRect();
    body.querySelectorAll('*').forEach(e => {
      if (e.closest('figure') || e.closest('.pin') || e.closest('svg')) return;
      const r = e.getBoundingClientRect();
      if (r.width && (r.bottom > br.bottom + 0.5 || r.right > br.right + 0.5)) problems.push(`${pg.id} overflow ${e.tagName}.${e.className} bottom ${((r.bottom - br.top) / 96).toFixed(2)}in`);
    });
    const ft = pg.querySelector('.ft'); if (ft) {
      const f = ft.getBoundingClientRect();
      pg.querySelectorAll('figure').forEach(fg => { const r = fg.getBoundingClientRect();
        if (r.left < f.right && r.right > f.left && r.top < f.bottom && r.bottom > f.top) problems.push(`${pg.id} footer covered by ${fg.querySelector('img').dataset.photo}`); });
    }
    // text boxes that collide with each other or a photo
    const boxes = [...body.querySelectorAll(':scope > .copy, :scope > .price, :scope > .home, :scope > figure')].map(e => [e, e.getBoundingClientRect()]);
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [a, A] = boxes[i], [c, Cr] = boxes[j];
      if (a.tagName === 'FIGURE' && c.tagName === 'FIGURE') continue;
      // measure the copy by its content, not its box
      const tight = el => { const rs = [...el.querySelectorAll('*')].map(x => x.getBoundingClientRect()).filter(x => x.width); return rs.length ? { left: Math.min(...rs.map(x => x.left)), right: Math.max(...rs.map(x => x.right)), top: Math.min(...rs.map(x => x.top)), bottom: Math.max(...rs.map(x => x.bottom)) } : el.getBoundingClientRect(); };
      const X = a.tagName === 'FIGURE' ? A : tight(a), Y = c.tagName === 'FIGURE' ? Cr : tight(c);
      if (X.left < Y.right - 1 && X.right > Y.left + 1 && X.top < Y.bottom - 1 && X.bottom > Y.top + 1) problems.push(`${pg.id} collision ${a.className || a.tagName} / ${c.className || c.tagName}`);
    }
  });
  return { photos, problems, pages: document.querySelectorAll('.page').length, fonts: [...document.fonts].map(f => f.family + ' ' + f.weight + ' ' + f.status) };
});
await p.pdf({ path: here + pdf, preferCSSPageSize: true, printBackground: true });
writeFileSync(here + place, JSON.stringify(info, null, 1));
console.log(JSON.stringify({ problems: info.problems, pages: info.pages, fonts: info.fonts }));
console.log(info.photos.map(x => `${x.page} ${x.photo} ${x.shown_in}in ${x.bleeds ? 'bleed' : 'framed'} ${x.ppi}ppi`).join('\n'));
await b.close();
