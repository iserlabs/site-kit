"""Cut static font instances from the listing site's own variable fonts (fonts/), so the PDFs
embed ordinary TrueType fonts instead of Type 3 outlines. Needs fonttools + brotli.
Writes brochure/fonts/*.woff2 (brochure) and print/fonts/*.ttf (sign rider, table card).
Run: python3 -I deliverables/brochure/make_fonts.py"""
import json
import pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
SRC = ROOT / 'fonts'
FONTS = json.loads((ROOT / 'listing.json').read_text())['design']['fonts']
SERIF, SANS = (FONTS[k]['file'].rsplit('.', 1)[0] for k in ('serif', 'sans'))
JOBS = [  # source, axis location, file stem, full name
    (SERIF, {'wght': 300, 'opsz': 72}, 'newsreader-300-display', 'Newsreader Display Light'),
    (SERIF, {'wght': 400, 'opsz': 72}, 'newsreader-400-display', 'Newsreader Display'),
    (SERIF, {'wght': 300, 'opsz': 24}, 'newsreader-300-text', 'Newsreader Text Light'),
    (SANS, {'wght': 400}, 'instrument-sans-400', 'Instrument Sans Regular'),
    (SANS, {'wght': 500}, 'instrument-sans-500', 'Instrument Sans Medium'),
]
for flavor, out in (('woff2', HERE / 'fonts'), (None, HERE.parent / 'print/fonts')):
    out.mkdir(parents=True, exist_ok=True)
    for src, loc, stem, full in JOBS:
        f = instantiateVariableFont(TTFont(SRC / f'{src}.woff2'), loc, updateFontNames=False)
        for rec in f['name'].names:
            if rec.nameID == 4: rec.string = full
            if rec.nameID == 6: rec.string = full.replace(' ', '')
        f.flavor = flavor
        f.save(out / f"{stem}.{'woff2' if flavor else 'ttf'}")
    print(out, sorted(p.name for p in out.iterdir()))
