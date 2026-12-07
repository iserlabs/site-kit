"""Print copies of the brochure and table card photos, from the photographer's originals (source/orig, with the
straightened copies in source/straight winning, via ../photo_source.py).
photos/       4,000 px on the long side, quality 90: the print shop file (about 350 ppi across a full page)
photos-email/ 2,400 px, quality 84: the emailed PDF (about 210 ppi across a full page, a lighter file)
ROTATE holds a measured angle for a photo that leans (photo_source.edge_lean_robust measures it, never a guess).
Run: python3 -I deliverables/brochure/prep_photos.py   (PHOTO_DIR=photos-email LONG=2400 Q=84 for the email set)"""
import json
import os
import pathlib
import sys

from PIL import ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from photo_source import load, rotate  # noqa: E402

BR = json.loads((HERE.parents[1] / 'listing.json').read_text())
USED = sorted({BR['brochure']['cover']['photo'], BR['brochure']['lot']['photo'], BR['brochure']['p8']['photo'],
               BR.get('print', {}).get('cardPhoto', 'p01'), *(h['photo'] for h in BR['copy']['homes'][:2]),
               *(p[0] for k in ('p4', 'p5', 'p6', 'p7') for p in BR['brochure'][k]['photos'])})
ROTATE = {}
OUT = HERE / os.environ.get('PHOTO_DIR', 'photos')
LONG = int(os.environ.get('LONG', '4000'))
Q = int(os.environ.get('Q', '90'))

OUT.mkdir(exist_ok=True)
for n in USED:
    im = rotate(load(n), ROTATE.get(n, 0))
    s = LONG / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), resample=1)  # LANCZOS
    im = im.filter(ImageFilter.UnsharpMask(radius=0.8, percent=40, threshold=2))
    im.save(OUT / f'{n}.jpg', quality=Q, optimize=True, progressive=True)
    print(n, im.size)
