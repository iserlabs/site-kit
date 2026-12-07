"""Build the listing's Reels (1080x1920, 30 fps, H.264) from listing.json kit.reels (site-kit listing profile,
lifted from the first listing build):
  - stills are straight push-ins / pans, windowed from the photographer's originals, never AI
  - one quiet lower-third per shot (the site's serif and sans) inside the safe zone
    (nothing above y=250 or below y=1520), on a soft scrim
  - end card in the site's look with the site address, the agent and the brokerage
Each shot: {"photo": "p26", "src": optional graded file under the project, "move": "push"|"pan",
"cx", "z", "a": [x, y], "cx2", "cy", "h", "text": [label, line, sub]}; text may name facts as {key}.
A shot may instead take {"clip": "film/clips/x.mp4", "fx", "ss"} to cut from a site clip.
  python3 build_reels.py [reel key|all]"""
import math
import pathlib
import subprocess
import sys

import numpy as np
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
R = HERE.parents[1]
sys.path.insert(0, str(R / 'tools'))
sys.path.insert(0, str(R / 'deliverables'))
from listing import DESIGN, DOMAIN, F, KIT, PLACE, colors, fill  # noqa: E402
from photo_source import load as load_photo  # noqa: E402

OUT = HERE / 'reels'
CACHE = HERE / '.cache'
W, H, FPS = 1080, 1920, 30
K = colors()
hexrgb = lambda h: tuple(int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4))  # noqa: E731
CHAR, CREAM, GOLD = hexrgb(K['dusk']), hexrgb(K.get('cream', K['stone'])), hexrgb(K['gold'])
SOFT, SUB = hexrgb(K.get('reelSoft', '#b9b3a8')), hexrgb(K.get('reelSub', '#e4ded2'))
SHOT_S, XF, CARD_F = 3.4, 12, 72          # shot seconds, dissolve frames, end card frames (2.4 s)
SAFE_TOP, SAFE_BOT = 250, 1520


# ---- fonts (the site's woff2 converted to ttf once, in a local cache)
def ttf(file):
    CACHE.mkdir(parents=True, exist_ok=True)
    out = CACHE / (pathlib.Path(file).stem + '.ttf')
    if not out.exists():
        f = TTFont(R / 'fonts' / file)
        f.flavor = None
        f.save(out)
    return str(out)


def font(file, size, w, opsz=None):
    f = ImageFont.truetype(ttf(file), size)
    try:
        axes = f.get_variation_axes()
    except Exception:   # a static font has no axes
        return f
    vals = []
    for a in axes:
        name = a.get('name', b'')
        name = name.decode() if isinstance(name, bytes) else str(name)
        if name.lower().startswith('weight'):
            vals.append(w)
        elif name.lower().startswith('optical') and opsz is not None:
            vals.append(opsz)
        else:
            vals.append(a.get('default', a['minimum']))
    f.set_variation_by_axes(vals)
    return f


def serif(size, w=380):
    return font(DESIGN['fonts']['serif']['file'], size, w, 36)


def sans(size, w=500):
    return font(DESIGN['fonts']['sans']['file'], size, w)


def spaced(d, xy, text, font, fill, track=0):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill)
        x += d.textlength(ch, font=font) + track


def spaced_w(d, text, font, track):
    return sum(d.textlength(c, font=font) + track for c in text) - track


# ---- end card
def endcard():
    im = Image.new('RGB', (W, H), CHAR)
    d = ImageDraw.Draw(im)

    def centered(y, text, font, fill, track=0):
        w = spaced_w(d, text, font, track)
        spaced(d, ((W - w) / 2, y), text, font, fill, track)
    centered(720, F['name'], serif(124, 360), CREAM)
    centered(880, PLACE.upper(), sans(30, 500), CREAM, 6)
    d.line([(W / 2 - 60, 960), (W / 2 + 60, 960)], fill=GOLD, width=2)
    centered(1010, DOMAIN, sans(54, 500), GOLD, 1)
    centered(1120, F['agent'], serif(50, 400), CREAM)
    centered(1190, F['broker'], sans(30, 400), SOFT, 1)
    return im


# ---- lower-third overlay for one shot: returns (rgba layer at full res)
def lower_third(label, line, sub=None):
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    a = np.zeros((H, 1), np.float32)
    for y in range(H):
        if y < 960:
            v = 0.0
        elif y < 1420:
            v = math.sin((y - 960) / 460 * math.pi / 2) ** 2
        else:
            v = max(0.0, 1 - (y - 1420) / 200) ** 1.5   # fades to nothing by y 1620, no hard edge
        a[y, 0] = 0.72 * v
    scrim = Image.fromarray((np.repeat(a, W, 1) * 255).astype(np.uint8), 'L')
    black = Image.new('RGBA', (W, H), (14, 15, 17, 255))
    black.putalpha(scrim)
    lay = Image.alpha_composite(lay, black)
    d = ImageDraw.Draw(lay)
    x, y = 84, 1250
    spaced(d, (x, y), label.upper(), sans(28, 600), GOLD, 5)
    d.line([(x, y + 52), (x + 56, y + 52)], fill=GOLD, width=2)
    d.text((x, y + 78), line, font=serif(76, 360), fill=CREAM)
    if sub:
        d.text((x, y + 178), sub, font=sans(34, 450), fill=SUB)
    return lay


def ease(p):
    return 0.5 * p + 0.5 * (0.5 - 0.5 * math.cos(math.pi * p))


# ---- sources
def load_orig(spec):
    if spec.get('src'):
        im = Image.open(R / spec['src']).convert('RGB')
    else:
        im = load_photo(spec['photo'])
    if im.height > 2900:   # keep >= 1.5x the output height; speeds the per-frame resize
        s = 2900 / im.height
        im = im.resize((round(im.width * s), 2900), Image.LANCZOS)
    return im


NFR = round(SHOT_S * FPS)


def still_frames(spec):
    """push or pan window, 9:16, sub-pixel Lanczos from the original."""
    im = load_orig(spec)
    sw, sh = im.size
    hf = spec.get('h', 1.0)
    h = hf * sh
    w = h * W / H
    cy = spec.get('cy', 0.5) * sh
    y0 = min(max(cy - h / 2, 0), sh - h)

    def xa_(cx, ww):
        return min(max(cx * sw - ww / 2, 0), sw - ww)
    for i in range(NFR):
        p = ease(i / (NFR - 1))
        if spec['move'] == 'push':
            z = 1 + (spec.get('z', 1.08) - 1) * p
            ww, hh = w / z, h / z
            X0 = xa_(spec['cx'], w)
            ax, ay = spec.get('a', (0.5, 0.5))
            x = X0 + ax * (w - ww)
            y = y0 + ay * (h - hh)
        else:
            ww, hh = w, h
            x = xa_(spec['cx'] + (spec['cx2'] - spec['cx']) * p, w)
            y = y0
        yield im.resize((W, H), Image.LANCZOS, box=(x, y, x + ww, y + hh))


def clip_frames(spec):
    """first SHOT_S seconds of a site clip, cropped to 9:16 around focal x, Lanczos up to 1080x1920."""
    src = R / spec['clip']
    cw = round(1080 * W / H)
    fx = spec.get('fx', 0.5)
    x = int(min(max(fx * 1920 - cw / 2, 0), 1920 - cw))
    cmd = ['ffmpeg', '-loglevel', 'error', '-ss', str(spec.get('ss', 0)), '-t', str(SHOT_S + 0.2), '-i', str(src),
           '-vf', f'fps={FPS},crop={cw}:1080:{x}:0,scale={W}:{H}:flags=lanczos', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']
    pr = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    n = 0
    while n < NFR:
        b = pr.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            break
        yield Image.frombytes('RGB', (W, H), b)
        n += 1
    pr.stdout.close()
    pr.wait()


def shot(spec):
    gen = clip_frames(spec) if 'clip' in spec else still_frames(spec)
    text = spec.get('text')
    lay = lower_third(*fill(list(text))) if text else None
    fin, fout = 14, 14
    for i, fr in enumerate(gen):
        if lay is not None:
            t0 = 14
            a = min(1, max(0, (i - t0) / fin)) * min(1, max(0, (NFR - 1 - i - 6) / fout))
            if a > 0:
                ly = lay.copy()
                ly.putalpha(ly.getchannel('A').point(lambda v: int(v * a)))
                fr = Image.alpha_composite(fr.convert('RGBA'), ly).convert('RGB')
        yield fr


def build(name, shots):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f'{name}.mp4'
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '16',
           '-profile:v', 'high', '-level', '4.1', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
           '-movflags', '+faststart', '-an', str(path)]
    ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    card = endcard()
    first = None
    count = 0
    tail = []

    def emit(im):
        nonlocal first, count
        if first is None:
            first = im.copy()
        ff.stdin.write(im.tobytes())
        count += 1
    clips = [(lambda s=s: shot(s)) for s in shots]

    def cardgen():
        for _ in range(CARD_F):
            yield card
    clips.append(cardgen)
    for ci, c in enumerate(clips):
        buf = []
        for i, fr in enumerate(c()):
            if tail and i < XF:
                emit(Image.blend(tail[i], fr, (i + 1) / (XF + 1)))
                continue
            buf.append(fr)
        if ci == len(clips) - 1:
            for fr in buf:
                emit(fr)
            tail = []
        else:
            for fr in buf[:-XF]:
                emit(fr)
            tail = buf[-XF:]
        print(name, 'clip', ci, 'frames so far', count, flush=True)
    ff.stdin.close()
    ff.wait()
    first.save(OUT / f'{name}-poster.jpg', quality=93)
    print(name, 'frames', count, 'seconds', round(count / FPS, 2))


JOBS = {r['key']: (r['file'], r['shots']) for r in KIT.get('reels') or []}

if __name__ == '__main__':
    w = sys.argv[1] if len(sys.argv) > 1 else 'all'
    for k, (n, s) in JOBS.items():
        if w in (k, 'all'):
            build(n, s)
