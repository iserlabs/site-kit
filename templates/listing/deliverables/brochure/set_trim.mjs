// Mark where the print shop cuts.
// The bleed PDF's pages are 11.25 x 8.75 in; the finished sheet is 11 x 8.5 in, centered. Chrome writes
// every box equal to the paper, so this sets TrimBox to the finished size and BleedBox to the whole page,
// and refuses a file whose pages are not the size it expects.
// node set_trim.mjs "<file.pdf>" [bleed inches, default 0.125]
import { PDFDocument } from 'pdf-lib';
import { readFileSync, writeFileSync } from 'node:fs';
const [,, file, bleedArg = '0.125'] = process.argv;
const b = parseFloat(bleedArg) * 72;
const doc = await PDFDocument.load(readFileSync(file));
const pages = doc.getPages();
for (const [k, p] of pages.entries()) {
  const { width, height } = p.getSize();
  const tw = width - 2 * b, th = height - 2 * b;
  if (Math.abs(tw - 11 * 72) > 1 || Math.abs(th - 8.5 * 72) > 1) {
    console.error(`page ${k + 1} is ${(width / 72).toFixed(3)} x ${(height / 72).toFixed(3)} in, not 11 x 8.5 plus bleed`);
    process.exit(1);
  }
  p.setBleedBox(0, 0, width, height);
  p.setTrimBox(b, b, tw, th);
}
const R = JSON.parse(readFileSync(new URL('../_resolved.json', import.meta.url), 'utf8'));
doc.setTitle(`${R.name} Brochure`);
writeFileSync(file, await doc.save({ useObjectStreams: false }));
const p0 = pages[0];
console.log(`${pages.length} pages; TrimBox ${JSON.stringify(p0.getTrimBox())}; BleedBox ${JSON.stringify(p0.getBleedBox())}`);
