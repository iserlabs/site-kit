#!/usr/bin/env python3
"""Web sizes of every photo: site/img/pNN-{900,1600,2400}.webp (2400 only when the source is 2400+ wide),
and source/sizes.json. The straightened copy in source/straight/ wins where it exists. A photo listed in
listing.json photos.withheld is never published.
  python3 tools/imgs.py"""
import json
import pathlib
from concurrent.futures import ProcessPoolExecutor

from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
R = pathlib.Path(__file__).resolve().parent.parent
P = json.load(open(R / 'source/photos.json'))
WITHHELD = set(json.loads((R / 'listing.json').read_text())['photos'].get('withheld', []))


def one(i):
    p = P[i]
    src = R / 'source/orig' / f"{p['id']}.{p['ext']}"
    if (R / 'source/straight' / f"{p['id']}.jpg").exists():
        src = R / 'source/straight' / f"{p['id']}.jpg"
    im = ImageOps.exif_transpose(Image.open(src)).convert('RGB')
    w = im.width
    out = []
    if f'p{i:02d}' not in WITHHELD:
        for W in (900, 1600, 2400):
            if W > w and W != 900:
                continue
            t = im.copy()
            t.thumbnail((W, W * 2), Image.LANCZOS)
            t.save(R / 'site/img' / f'p{i:02d}-{W}.webp', 'WEBP', quality=82, method=5)
            out.append(W)
    return i, w, im.height, out


if __name__ == '__main__':
    (R / 'site/img').mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(8) as ex:
        res = list(ex.map(one, range(len(P))))
    json.dump({f'p{i:02d}': {'w': w, 'h': h, 'sizes': s} for i, w, h, s in res}, open(R / 'source/sizes.json', 'w'), indent=0)
    print('imgs:', len(res), 'photos,', sum(1 for r in res if r[3]), 'published')
