// Build the two QR print pieces as print-ready PDFs: a 24 x 6 in sign rider and a 5 x 7 in table card
// (site-kit listing profile, lifted from the first listing build).
// Each page = trim + 0.125 in bleed on every side + a 0.5 in slug for crop marks and a file note.
// Copy is the site's own words (listing.json through deliverables/_resolved.json): the address, the tagline,
// the site address and the print call to action. Each piece carries its own QR code (deliverables/qr).
// Previews (previews/<name>-trim.png and -full.png) are made from the PDFs by tools/build.sh.
// Run: node deliverables/print/build_print.mjs   then   node deliverables/print/set_boxes.mjs <pdfs>
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DEL = join(HERE, '..');
const R = JSON.parse(readFileSync(join(DEL, '_resolved.json'), 'utf8'));
const FONTS = 'file://' + join(HERE, 'fonts');
const K = R.colors;
const CHAR = K.dusk, STONE = K.stone, GOLD = K.gold, GOLDL = K.goldText, SLATE = K.slate;
const BLEED = 0.125, SLUG = 0.5; // inches
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function qr(file, sizeIn) {
  // The tracked SVG inlined as vector: the code plus a 4-module quiet zone on each side.
  let s = readFileSync(join(DEL, 'qr', file), 'utf8').replace(/<\?xml[^>]*>\s*/, '');
  return s.replace(/width="(\d+)" height="(\d+)"/, (m, w, h) => `viewBox="0 0 ${w} ${h}" width="${sizeIn}in" height="${sizeIn}in" shape-rendering="crispEdges" style="display:block;background:#fff"`);
}

// The site's icon (listing.json design.mark), on a gold ground line.
const mark = (h, color) => {
  const m = R.mark;
  if (!m) return '';
  const [, , vw, vh] = m.viewBox.split(' ').map(Number);
  const [gx, gy, gw, gh] = m.ground;
  return `<svg viewBox="${m.viewBox}" style="display:block;height:${h}in;width:${(h * vw / vh).toFixed(3)}in" aria-hidden="true">
<path d="${m.path}" fill="none" stroke="${color}" stroke-width="${m.stroke || 26}" stroke-linejoin="round"/>
<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="${GOLD}"/></svg>`;
};

function marks(w, h) {
  // Crop marks at each trim corner, outside the bleed: 0.1875 to 0.4375 in out from the trim.
  const o1 = 0.1875, o2 = 0.4375, W = w + 2 * SLUG, H = h + 2 * SLUG, L = [];
  const x0 = SLUG, x1 = SLUG + w, y0 = SLUG, y1 = SLUG + h;
  for (const x of [x0, x1]) for (const [a, b] of [[y0 - o2, y0 - o1], [y1 + o1, y1 + o2]]) L.push([x, a, x, b]);
  for (const y of [y0, y1]) for (const [a, b] of [[x0 - o2, x0 - o1], [x1 + o1, x1 + o2]]) L.push([a, y, b, y]);
  return `<svg class="marks" viewBox="0 0 ${W} ${H}" width="${W}in" height="${H}in">` +
    L.map(([a, b, c, d]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="#000" stroke-width="0.0035"/>`).join('') + '</svg>';
}

function page({ w, h, note, art, ground, bleedArt = '' }) {
  const W = w + 2 * SLUG, H = h + 2 * SLUG;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Newsreader";src:url(${FONTS}/newsreader-400-display.ttf);font-weight:400}
@font-face{font-family:"Newsreader";src:url(${FONTS}/newsreader-300-display.ttf);font-weight:300}
@font-face{font-family:"Newsreader Text";src:url(${FONTS}/newsreader-300-text.ttf);font-weight:300}
@font-face{font-family:"Instrument Sans";src:url(${FONTS}/instrument-sans-400.ttf);font-weight:400}
@font-face{font-family:"Instrument Sans";src:url(${FONTS}/instrument-sans-500.ttf);font-weight:500}
@page{size:${W}in ${H}in;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-font-smoothing:antialiased;font-kerning:normal}
.sheet{position:relative;width:${W}in;height:${H}in;overflow:hidden}
.bleed{position:absolute;left:${SLUG - BLEED}in;top:${SLUG - BLEED}in;width:${w + 2 * BLEED}in;height:${h + 2 * BLEED}in;background:${ground};overflow:hidden}
.trim{position:absolute;left:${SLUG}in;top:${SLUG}in;width:${w}in;height:${h}in}
.marks{position:absolute;left:0;top:0}
.note{position:absolute;left:${SLUG + 0.3}in;top:${H - 0.17}in;font:6pt/1 "Instrument Sans",Arial,sans-serif;color:#000;white-space:nowrap}
</style></head><body><div class="sheet"><div class="bleed">${bleedArt}</div><div class="trim">${art}</div>${marks(w, h)}
<div class="note">${note}</div></div></body></html>`;
}

// Sign rider: charcoal like the site, the tagline in cream, the site address in gold, the QR on a white tile
// (a code needs dark modules on a light ground to scan).
const QS = 5.2;
const SIGN = {
  name: `${R.slug}-sign-rider-24x6`, w: 24, h: 6, ground: CHAR,
  note: `${esc(R.name)} sign rider &middot; trim 24 x 6 in &middot; bleed 0.125 in &middot; QR opens ${R.site}/?via=sign`,
  art: `
<div id="fit" style="position:absolute;left:0.62in;top:0;width:${24 - 0.62 - QS - 0.4 - 0.75}in;height:6in;display:flex;flex-direction:column;justify-content:center">
  <div class="l1" style="font-family:Newsreader;font-weight:400;font-size:1.6in;line-height:1;letter-spacing:-0.012em;white-space:nowrap;color:${STONE}">${esc(R.tagline)}</div>
  <div style="display:flex;align-items:center;gap:0.42in;margin-top:0.5in">
    ${mark(0.82, STONE)}
    <div class="l2" style="font-family:'Instrument Sans';font-weight:500;font-size:0.92in;line-height:1;letter-spacing:0.005em;white-space:nowrap;color:${GOLD}">${esc(R.siteLabel)}</div>
  </div>
</div>
<div style="position:absolute;right:0.4in;top:${(6 - QS) / 2}in">${qr('qr-s.svg', QS)}</div>`,
};

// Table card: the house across the top, then the address, the tagline, and the QR.
const PH = 2.55; // photo height inside the trim
const photo = 'file://' + join(DEL, 'brochure', 'photos', `${R.cardPhoto}.jpg`);
const CARD = {
  name: `${R.slug}-table-card-5x7`, w: 5, h: 7, ground: STONE,
  note: `${esc(R.name)} table card &middot; trim 5 x 7 in &middot; bleed 0.125 in &middot; QR opens ${R.site}/?via=table`,
  bleedArt: `<img data-photo="${R.cardPhoto}" src="${photo}" style="position:absolute;left:0;top:0;width:${5 + 2 * BLEED}in;height:${PH + BLEED}in;object-fit:cover;object-position:${R.cardPos}">`,
  art: `
<div style="position:absolute;left:0;top:${PH}in;width:5in;height:${7 - PH}in;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:${CHAR}">
  <div style="font-family:'Instrument Sans';font-weight:500;font-size:7pt;letter-spacing:0.24em;text-transform:uppercase;color:${GOLDL}">${esc(R.place)}</div>
  <div style="margin-top:0.09in;font-family:Newsreader;font-weight:300;font-size:31pt;line-height:1.02;letter-spacing:-0.01em">${esc(R.name)}</div>
  <div style="margin-top:0.06in;font-family:'Newsreader Text';font-weight:300;font-size:12.5pt;line-height:1.2;color:${SLATE}">${esc(R.tagline)}</div>
  <div style="margin-top:0.16in">${qr('qr-t.svg', 2.05)}</div>
  <div style="margin-top:0.04in;font-family:'Instrument Sans';font-weight:500;font-size:13pt;letter-spacing:0.01em">${esc(R.siteLabel)}</div>
  <div style="margin-top:0.07in;font-family:'Instrument Sans';font-weight:500;font-size:6.5pt;letter-spacing:0.2em;text-transform:uppercase;color:${SLATE}">${esc(R.cta)}</div>
</div>`,
};

const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || `${process.env.HOME}/.claude/bin/chrome-headless` });
for (const job of [SIGN, CARD]) {
  const W = job.w + 2 * SLUG, H = job.h + 2 * SLUG;
  writeFileSync(join(HERE, job.name + '.html'), page(job));
  const p = await b.newPage();
  await p.goto('file://' + join(HERE, job.name + '.html'), { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  // Sign rider: size the two lines to the measured width so the longer one fills its column exactly.
  const fit = await p.evaluate(() => {
    const box = document.getElementById('fit'); if (!box) return null;
    const l1 = box.querySelector('.l1'), avail = box.clientWidth, w1 = l1.scrollWidth;
    if (w1 > avail) { const k = avail / w1; l1.style.fontSize = (parseFloat(getComputedStyle(l1).fontSize) * k) + 'px'; }
    return { avail_in: +(avail / 96).toFixed(2), line1_in: +(l1.scrollWidth / 96).toFixed(2), line1_pt: +(parseFloat(getComputedStyle(l1).fontSize) * 0.75).toFixed(1) };
  });
  const info = await p.evaluate(() => {
    const t = document.querySelector('.trim').getBoundingClientRect(); const bad = [];
    document.querySelectorAll('.trim *').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return;
      if (e.tagName !== 'svg' && (e.closest('svg') || e.children.length)) return; // leaf text and whole graphics only
      if (r.left < t.left + 0.25 * 96 - 1 || r.right > t.right - 0.25 * 96 + 1 || r.top < t.top + 0.25 * 96 - 1 || r.bottom > t.bottom - 0.25 * 96 + 1) {
        if (!e.closest('svg') || e.tagName === 'svg') bad.push(e.tagName + ' ' + (e.textContent || '').trim().slice(0, 30)); } });
    const im = document.querySelector('img[data-photo]'); let ppi = null;
    if (im) { const r = im.getBoundingClientRect(); ppi = Math.round(1 / Math.max(r.width / 96 / im.naturalWidth, r.height / 96 / im.naturalHeight)); }
    return { outside_safe_area: bad, fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight), photo_ppi: ppi };
  });
  await p.pdf({ path: join(HERE, job.name + '.pdf'), width: `${W}in`, height: `${H}in`, printBackground: true, preferCSSPageSize: true });
  console.log(job.name, JSON.stringify({ fit, ...info }));
  await p.close();
}
await b.close();
