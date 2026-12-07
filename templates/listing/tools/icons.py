#!/usr/bin/env python3
"""Tab icon and link preview (site-kit listing profile; lifted from the first listing build).
  - assets/icon-512.png, if the brand supplied one, is used as is (a real asset always beats a drawing).
  - otherwise the icon is drawn from listing.json design.mark (its SVG path as strokes in the site's
    stone color on dusk, on one gold ground line).
  - og.jpg is the real photo named by site.ogPhoto, 1200 x 630.
  python3 tools/icons.py  -> site/favicon.ico, favicon-32.png, apple-touch-icon.png, icon-512.png, og.jpg"""
import pathlib
import re
import sys

from PIL import Image, ImageDraw, ImageOps

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from listing import DESIGN, ROOT, SITE, colors  # noqa: E402

S = ROOT / 'site'
S.mkdir(exist_ok=True)
K = colors()
rgb = lambda h: tuple(int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))  # noqa: E731


def polylines(d):
    """M, L, H, V (absolute) from an SVG path into lists of points."""
    out, cur, x, y = [], None, 0.0, 0.0
    for cmd, args in re.findall(r'([MLHVZ])([^MLHVZ]*)', d.upper()):
        n = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', args)]
        if cmd == 'M':
            x, y = n[0], n[1]
            cur = [(x, y)]
            out.append(cur)
            n = n[2:]
            cmd = 'L'
        if cmd == 'L':
            for i in range(0, len(n), 2):
                x, y = n[i], n[i + 1]
                cur.append((x, y))
        elif cmd == 'H':
            for v in n:
                x = v
                cur.append((x, y))
        elif cmd == 'V':
            for v in n:
                y = v
                cur.append((x, y))
        elif cmd == 'Z' and cur:
            cur.append(cur[0])
    return out


asset = ROOT / 'assets/icon-512.png'
if asset.exists():
    im = Image.open(asset).convert('RGB').resize((512, 512), Image.LANCZOS)
else:
    m = DESIGN.get('mark')
    im = Image.new('RGB', (512, 512), rgb(K['dusk']))
    if m:
        d = ImageDraw.Draw(im)
        vx, vy, vw, vh = (float(v) for v in m['viewBox'].split())
        if vx >= 0 and vy >= 0 and vx + vw <= 512 and vy + vh <= 512:   # drawn for a 512 canvas: keep it as drawn
            s, ox, oy = 1.0, 0.0, 0.0
        else:
            s = min(432 / vw, 432 / vh)
            ox, oy = (512 - vw * s) / 2 - vx * s, (512 - vh * s) / 2 - vy * s
        tx = lambda p: (ox + p[0] * s, oy + p[1] * s)  # noqa: E731
        sw = round(m.get('stroke', 26) * s)
        for line in polylines(m['path']):
            d.line([tx(p) for p in line], fill=rgb(K.get('cream', K['stone'])), width=sw, joint='curve')
        gx, gy, gw, gh = m['ground']
        a, b = tx((gx, gy)), tx((gx + gw, gy + gh))
        d.rectangle((a[0], a[1], b[0], b[1]), fill=rgb(K['gold']))
im.save(S / 'icon-512.png')
im.resize((180, 180), Image.LANCZOS).save(S / 'apple-touch-icon.png')
im.resize((32, 32), Image.LANCZOS).save(S / 'favicon-32.png')
im.save(S / 'favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])

og_src = ROOT / 'assets/og.jpg'
if og_src.exists():
    og = Image.open(og_src).convert('RGB')
else:
    n = SITE.get('ogPhoto', 'p01')
    src = S / f'img/{n}-2400.webp'
    og = Image.open(src if src.exists() else S / f'img/{n}-1600.webp').convert('RGB')
ImageOps.fit(og, (1200, 630), Image.LANCZOS, centering=(.5, .55)).save(S / 'og.jpg', quality=86)
print('icons + og written', '(icon from assets/)' if asset.exists() else '(icon drawn from design.mark)')
