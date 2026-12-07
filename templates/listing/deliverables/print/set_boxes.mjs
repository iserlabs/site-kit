// Set TrimBox and BleedBox on the print PDFs so a print shop's preflight reads the trim and the bleed.
// Sets the boxes with pdf-lib.
// node set_boxes.mjs <file.pdf> ...
import { PDFDocument } from 'pdf-lib';
import { readFileSync, writeFileSync } from 'node:fs';
const SLUG = 0.5 * 72, BLEED = 0.125 * 72;
for (const f of process.argv.slice(2)) {
  const doc = await PDFDocument.load(readFileSync(f));
  for (const p of doc.getPages()) {
    const { width: W, height: H } = p.getSize();
    p.setTrimBox(SLUG, SLUG, W - 2 * SLUG, H - 2 * SLUG);
    p.setBleedBox(SLUG - BLEED, SLUG - BLEED, W - 2 * SLUG + 2 * BLEED, H - 2 * SLUG + 2 * BLEED);
    console.log(f.split('/').pop(), 'trim', ((W - 2 * SLUG) / 72).toFixed(3), 'x', ((H - 2 * SLUG) / 72).toFixed(3), 'in');
  }
  writeFileSync(f, await doc.save({ useObjectStreams: false }));
}
