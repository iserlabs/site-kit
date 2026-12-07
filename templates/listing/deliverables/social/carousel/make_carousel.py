"""Carousel frames, 1080 x 1350 (4:5), from the photographer's originals.
Frames come from listing.json kit.carousel.frames: [photo, name, center x, center y, zoom], as fractions
of the photo; zoom 1 = the tallest 4:5 window the photo allows. kit.carousel.rotate holds a measured
angle per photo if one is ever needed. Names: NN-what-it-shows-photoNN.jpg.
Run: python3 -I deliverables/social/carousel/make_carousel.py"""
import pathlib
import sys

from PIL import Image, ImageFilter

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1]))
sys.path.insert(0, str(HERE.parents[2] / 'tools'))
from photo_source import load, rotate  # noqa: E402
from listing import KIT  # noqa: E402

CAR = KIT.get('carousel') or {}
FRAMES = CAR.get('frames') or []
ROTATE = CAR.get('rotate') or {}
W, H = 1080, 1350

for old in HERE.glob('[0-9][0-9]-*.jpg'):
    old.unlink()
for k, (n, name, cx, cy, z) in enumerate(FRAMES, 1):
    im = rotate(load(n), ROTATE.get(n, 0))
    ch = im.height / z
    cw = ch * W / H
    if cw > im.width:
        cw, ch = im.width / z, im.width / z * H / W
    x0 = min(max(cx * im.width - cw / 2, 0), im.width - cw)
    y0 = min(max(cy * im.height - ch / 2, 0), im.height - ch)
    out = im.crop((round(x0), round(y0), round(x0 + cw), round(y0 + ch))).resize((W, H), Image.LANCZOS)
    out = out.filter(ImageFilter.UnsharpMask(radius=0.6, percent=35, threshold=2))
    f = HERE / f'{k:02d}-{name}-photo{n[1:]}.jpg'
    out.save(f, quality=90, optimize=True, progressive=True, subsampling=0)
    print(f.name, f'crop {round(cw)}x{round(ch)} from {im.width}x{im.height} at x {round(x0)}', f'{f.stat().st_size // 1024} KB')
