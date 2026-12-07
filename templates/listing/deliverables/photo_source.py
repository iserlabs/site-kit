"""Shared photo source for the listing kit (brochure, carousel, print, Reels, email pictures).
p-number -> the photographer's original (source/photos.json index), with the straightened copy in
source/straight/ winning where it exists (same rule as tools/imgs.py). Withheld photos refuse to load.
`lean` measures how far a photo's vertical edges tilt, per third of the frame, so a rotation is
measured, never guessed (a tilt shows the same sign left and right; converging verticals do not)."""
import json
import math
import pathlib

import numpy as np
from PIL import Image, ImageOps

Image.MAX_IMAGE_PIXELS = None
R = pathlib.Path(__file__).resolve().parents[1]
P = json.load(open(R / 'source/photos.json'))
WITHHELD = set(json.loads((R / 'listing.json').read_text())['photos'].get('withheld', []))


def path(n):
    if n in WITHHELD:
        raise SystemExit(f'{n} is withheld and never used')
    p = P[int(n.lstrip('p'))]
    s = R / 'source/straight' / f"{p['id']}.jpg"
    return s if s.exists() else R / 'source/orig' / f"{p['id']}.{p['ext']}"


def load(n):
    return ImageOps.exif_transpose(Image.open(path(n))).convert('RGB')


def rotate(im, deg):
    """Same geometric correction as tools/straighten.py: rotate, crop the corners away, back to full size."""
    if not deg:
        return im
    W, H = im.size
    r = im.rotate(deg, Image.BICUBIC, expand=False)
    t = math.radians(abs(deg))
    k = 1 / (math.cos(t) + (max(W, H) / min(W, H)) * math.sin(t))
    w, h = W * k, H * k
    return r.crop((round((W - w) / 2), round((H - h) / 2), round((W + w) / 2), round((H + h) / 2))).resize((W, H), Image.LANCZOS)


def lean(im, box=None):
    """Dominant tilt of near-vertical edges, in degrees (positive = tops lean right), for the left, middle
    and right thirds. Edge pixels whose gradient is within 6 degrees of horizontal vote, weighted by strength."""
    g = im.convert('L')
    g.thumbnail((1600, 1600))
    a = np.asarray(g, np.float32)
    if box:
        x0, y0, x1, y1 = box
        a = a[int(y0 * a.shape[0]):int(y1 * a.shape[0]), int(x0 * a.shape[1]):int(x1 * a.shape[1])]
    gy, gx = np.gradient(a)
    m = np.hypot(gx, gy)
    ang = np.degrees(np.arctan2(gy, gx))
    ang = np.where(ang > 90, ang - 180, np.where(ang < -90, ang + 180, ang))   # deviation of the edge from vertical
    out = []
    W = a.shape[1]
    for c0, c1 in ((0, W // 3), (W // 3, 2 * W // 3), (2 * W // 3, W)):
        mm, aa = m[:, c0:c1], ang[:, c0:c1]
        sel = (mm > np.percentile(mm, 97)) & (np.abs(aa) < 6)
        if sel.sum() < 200:
            out.append(None); continue
        h, e = np.histogram(aa[sel], bins=120, range=(-6, 6), weights=mm[sel] ** 2)
        h = np.convolve(h, np.ones(5) / 5, 'same')
        out.append(round(float((e[h.argmax()] + e[h.argmax() + 1]) / 2), 2))
    return out


def edge_lean(im, x0, x1, y0, y1):
    """tools/straighten.py's measure: fit a line to the strongest edge in a box (coordinates on a
    1,000-px-wide copy); returns (lean in degrees, fit error in px)."""
    a = np.asarray(im.convert('L'), np.float32); s = a.shape[1] / 1000; pts = []
    for y in np.linspace(y0 * s, y1 * s, 25).astype(int):
        row = a[y - 3:y + 4].mean(0); g = np.abs(row[2:] - row[:-2])
        pts.append((y, int(x0 * s) + int(np.argmax(g[int(x0 * s):int(x1 * s)])) + 1))
    ys, xs = np.array(pts).T; m, c = np.polyfit(ys, xs, 1)
    return round(math.degrees(math.atan(m)), 2), round(float(np.median(np.abs(xs - (m * ys + c)))), 1)


def edge_lean_robust(im, x0, x1, y0, y1, rows=80):
    """Like edge_lean, on full resolution, with a RANSAC line fit so a stray edge in a row cannot pull the
    line. Coordinates are fractions of the frame (0 to 1). Returns (lean degrees, inlier share, rms px)."""
    a = np.asarray(im.convert('L'), np.float32); H, W = a.shape
    X0, X1 = int(x0 * W), int(x1 * W); pts = []
    for y in np.linspace(y0 * H, y1 * H, rows).astype(int):
        row = a[y - 2:y + 3, X0:X1].mean(0); g = np.abs(row[2:] - row[:-2])
        if g.max() > 8: pts.append((y, X0 + int(np.argmax(g)) + 1))
    P_ = np.array(pts, float); best = None
    rng = np.random.default_rng(1)
    for _ in range(300):
        i, j = rng.choice(len(P_), 2, replace=False)
        if P_[i, 0] == P_[j, 0]: continue
        m = (P_[j, 1] - P_[i, 1]) / (P_[j, 0] - P_[i, 0]); c = P_[i, 1] - m * P_[i, 0]
        inl = np.abs(P_[:, 1] - (m * P_[:, 0] + c)) < 2.5
        if best is None or inl.sum() > best.sum(): best = inl
    m, c = np.polyfit(P_[best, 0], P_[best, 1], 1)
    rms = float(np.sqrt(np.mean((P_[best, 1] - (m * P_[best, 0] + c)) ** 2)))
    return round(math.degrees(math.atan(m)), 2), round(best.mean(), 2), round(rms, 2)
