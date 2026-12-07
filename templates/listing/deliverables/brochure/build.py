"""Build the 8-page brochure (11 x 8.5 in landscape, photos to the edge of the page), site-kit listing profile,
lifted from the first listing build.
Every line of copy comes from listing.json through tools/listing.py, the site's one source of words and
figures, so the brochure cannot drift from the live page. Photo picks and their crops: listing.json brochure.
Nothing here states a sale projection, rental income or separate use of a second home.
Env: BLEED_IN 0 (emailed PDF) or 0.125 (print shop file); PHOTO_DIR photos-email or photos; OUT_HTML.
Run: python3 -I deliverables/brochure/build.py"""
import base64
import os
import re
import sys
from html import escape as E
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from listing import C as CH, DATA, DESIGN, DOMAIN, EXPLORE, F, FACT_ROWS, FOOTER_NOTE, HOMES, INTRO, NAME, OFFER_LABEL, PLACE, SPECS, SYSTEMS, TAGLINE, fill, themed  # noqa: E402

PHOTOS = os.environ.get('PHOTO_DIR', 'photos')
B = float(os.environ.get('BLEED_IN', '0'))
BH = 6.55   # bottom of the photo area on interior pages, inches below the top margin
BR = DATA['brochure']
CTA = fill(DATA.get('print', {}).get('cta', 'Walk through the house in 3D'))


def b64(p):
    return base64.b64encode(Path(p).read_bytes()).decode()


def font_faces():
    Fd = HERE / 'fonts'

    def face(fam, file, w):
        return (f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{w};'
                f'src:url(data:font/woff2;base64,{b64(Fd / file)}) format("woff2")}}\n')
    return (face('Newsreader', 'newsreader-300-display.woff2', 300) +
            face('Newsreader', 'newsreader-400-display.woff2', 400) +
            face('Newsreader Text', 'newsreader-300-text.woff2', 300) +
            face('Instrument Sans', 'instrument-sans-400.woff2', 400) +
            face('Instrument Sans', 'instrument-sans-500.woff2', 500))


def qr_svg():
    s = (ROOT / 'deliverables/qr/qr-b.svg').read_text()
    s = re.sub(r'<\?xml[^>]*\?>', '', s)
    return s.replace('width="370" height="370"', 'viewBox="0 0 370 370" width="100%" height="100%" shape-rendering="crispEdges"', 1)


def mark(cls=''):
    """The site's icon (listing.json design.mark), drawn as vector so it prints sharp at any size."""
    m = DESIGN.get('mark')
    if not m:
        return ''
    x, y, w, h = m['ground']
    return (f'<svg class="mark {cls}" viewBox="{m["viewBox"]}" aria-hidden="true">'
            f'<path d="{m["path"]}" fill="none" '
            f'stroke="currentColor" stroke-width="{m.get("stroke", 26)}" stroke-linejoin="round"/>'
            f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{DESIGN["colors"]["gold"]}"/></svg>')


def img(n, pos=''):
    style = f' style="object-position:{pos}"' if pos else ''
    return f'<img class="ph" data-photo="{n}" src="{PHOTOS}/{n}.jpg" alt=""{style}>'


def fig(n, left, top, w, h, pos='', bleed='', extra=''):
    """A photo placed on the body grid (inches). `bleed` names the sides (t r b l) that run off the
    paper: the figure grows past the page edge there and the page clips it."""
    if 'l' in bleed:
        e = 0.8 + B + 0.04; left, w = left - e, w + e
    if 'r' in bleed:
        w += 0.8 + B + 0.04
    if 't' in bleed:
        e = 0.76 + B + 0.04; top, h = top - e, h + e
    if 'b' in bleed:
        h += 0.7 + B + 0.3 + (6.83 - BH)   # down past the footer band to the page edge, which clips it
    return (f'<figure class="fig" style="left:{left:.3f}in;top:{top:.3f}in;width:{w:.3f}in;height:{h:.3f}in{extra}">'
            f'{img(n, pos)}</figure>')


def foot(k, dark=False, left=0.0):
    cls = ' dk' if dark else ''
    st = f' style="margin-left:{left}in"' if left else ''
    return f'<footer class="ft{cls}"{st}><span>{E(NAME)}</span><span>{k} of 8</span></footer>'


def pts(items, cls='pts'):
    return f'<ul class="{cls}">' + ''.join(f'<li>{E(x)}</li>' for x in items) + '</ul>'


CSS = themed('\n' + (HERE / 'brochure.css').read_text())
CSS += f'''
@page{{size:{11 + 2 * B}in {8.5 + 2 * B}in;margin:0}}
.page{{width:{11 + 2 * B}in;height:{8.5 + 2 * B}in;padding:{0.76 + B}in {0.8 + B}in {0.7 + B}in}}
.cover{{padding:0 0 {0.62 + B}in}}
.cover .hero{{width:100%;height:{6.3 + B}in}}
.cover .name{{padding-top:0.06in}}
'''


def photos(key):
    return BR[key]['photos']


P = []
cv = BR['cover']
# 1 cover
P.append(f'''<section class="page dark cover" id="p1">
<div class="hero">{img(cv["photo"], cv["pos"])}</div>
<div class="name">{mark()}<h1>{E(F["name"])}</h1><p class="place">{E(PLACE)}</p></div>
</section>''')

# 2 the opening line and the homes side by side
h1, h2 = HOMES[0], HOMES[1]
P.append(f'''<section class="page p2" id="p2"><div class="body">
<div class="copy" style="left:0;top:0;width:6.4in"><p class="lbl">{E(PLACE)}</p><h2>{E(TAGLINE)}</h2>
<p class="lede" style="margin-top:0.2in;max-width:6in">{E(INTRO)}</p></div>
<div class="price"><p class="lbl">{E(OFFER_LABEL)}</p><p class="v">{E(F["price"])}</p></div>
{fig(h1["photo"], 0, 1.86, 4.55, 3.95, pos=BR["homes"][0]["pos"], bleed="l")}
{fig(h2["photo"], 4.85, 1.86, 4.55, 3.95, pos=BR["homes"][1]["pos"], bleed="r")}
<div class="home" style="left:0;top:5.98in;width:4.55in"><h3>{E(h1["name"])}</h3><p>{E(h1["line"])}</p></div>
<div class="home" style="left:4.85in;top:5.98in;width:4.55in"><h3>{E(h2["name"])}</h3><p>{E(h2["line"])}</p></div>
</div>{foot(2)}</section>''')

# 3 the lot: the drone photo with the site's own numbered key (lot explorer), on charcoal like the site
lt = BR['lot']
LOT = CH[lt['chapter']]
points = {p['id']: p for p in (EXPLORE or {}).get('points', [])}
pins = ''.join(f'<div class="pin" style="left:{x}in;top:{y}in">{i}</div>\n' for i, (x, y) in enumerate(lt['pins'], 1))
keys = ''.join(f'<li><span class="n">{i}</span><span><b>{E(points[k]["name"])}</b><span>{E(points[k]["text"])}</span></span></li>\n'
               for i, k in enumerate(lt['keys'], 1))
P.append(f'''<section class="page dark p3" id="p3"><div class="body">
{fig(lt["photo"], 0, 0, 6.05, BH, pos=lt["pos"], bleed="tlb")}
{pins}<div class="copy" style="left:6.45in;top:0;width:2.95in"><p class="lbl">{E(LOT["label"])}</p><h2>{E(LOT["title"])}</h2>
<p class="b">{E(LOT["body"])}</p>
<ol class="keys">
{keys}</ol>
<p class="cap" style="margin-top:0.14in">{E(lt["caption"])}</p>
{pts(SPECS)}</div>
</div>{foot(3, dark=True, left=6.45)}</section>''')

# 4 a chapter and its sub-chapter, three photos
H, K = CH[BR['p4']['chapter']], CH[BR['p4']['sub']]
(a, ap), (b, bp), (c, cp) = photos('p4')
P.append(f'''<section class="page p4" id="p4"><div class="body">
<div class="copy" style="left:0;top:0;width:3.3in"><p class="lbl">{E(H["label"])}</p><h2>{E(H["title"])}</h2><p class="b">{E(H["body"])}</p>
{pts(H["points"])}
<p class="lbl" style="margin-top:0.36in">{E(K["label"])}</p><h3>{E(K["title"])}</h3><p class="b">{E(K["body"])}</p></div>
{fig(a, 3.7, 0, 5.7, 3.72, pos=ap, bleed="tr")}
{fig(b, 3.7, 3.97, 2.73, BH - 3.97, pos=bp)}
{fig(c, 6.67, 3.97, 2.73, BH - 3.97, pos=cp, bleed="r")}
</div>{foot(4)}</section>''')

# 5 a chapter, then the systems and lower level
U = CH[BR['p5']['chapter']]
(a, ap), (b, bp), (c, cp) = photos('p5')
sysblock = (f'<p class="lbl" style="margin-top:0.36in">{E(SYSTEMS["label"])}</p><h3>{E(SYSTEMS["heading"])}</h3><p class="b">{E(SYSTEMS["body"])}</p>'
            if SYSTEMS else '')
P.append(f'''<section class="page p5" id="p5"><div class="body">
{fig(a, 0, 0, 5.7, 3.72, pos=ap, bleed="tl")}
{fig(b, 0, 3.97, 2.73, BH - 3.97, pos=bp, bleed="l")}
{fig(c, 2.97, 3.97, 2.73, BH - 3.97, pos=cp)}
<div class="copy" style="left:6.1in;top:0;width:3.3in"><p class="lbl">{E(U["label"])}</p><h2>{E(U["title"])}</h2><p class="b">{E(U["body"])}</p>
{pts(U["points"])}
{sysblock}</div>
</div>{foot(5)}</section>''')

# 6 a chapter on charcoal, one wide photo and two stacked
Cc = CH[BR['p6']['chapter']]
(a, ap), (b, bp), (c, cp) = photos('p6')
P.append(f'''<section class="page dark p6" id="p6"><div class="body">
<div class="copy" style="left:0;top:0;width:3.8in"><p class="lbl">{E(Cc["label"])}</p><h2>{E(Cc["title"])}</h2></div>
<div class="copy" style="left:4.1in;top:0.02in;width:5.3in"><p>{E(Cc["body"])}</p>{pts(Cc["points"], "grid2")}</div>
{fig(a, 0, 2.12, 6.1, BH - 2.12, pos=ap, bleed="lb")}
{fig(b, 6.35, 2.12, 3.05, (BH - 2.12 - 0.22) / 2, pos=bp, bleed="r")}
{fig(c, 6.35, 2.12 + (BH - 2.12 - 0.22) / 2 + 0.22, 3.05, (BH - 2.12 - 0.22) / 2, pos=cp, bleed="r")}
</div>{foot(6, dark=True, left=6.35)}</section>''')

# 7 a chapter and the town
G, T = CH[BR['p7']['chapter']], CH[BR['p7']['sub']]
(a, ap), (b, bp) = photos('p7')
P.append(f'''<section class="page p7" id="p7"><div class="body">
<div class="copy" style="left:0;top:0;width:5.85in"><p class="lbl">{E(G["label"])}</p><h2>{E(G["title"])}</h2>
<p class="b" style="max-width:5.4in">{E(G["body"])}</p>{pts(G["points"], "row")}</div>
{fig(a, 0, 2.32, 5.85, BH - 2.32, pos=ap, bleed="lb")}
{fig(b, 6.2, 0, 3.2, 2.15, pos=bp, bleed="tr")}
<div class="copy" style="left:6.2in;top:2.42in;width:3.2in"><p class="lbl">{E(T["label"])}</p><h3>{E(T["title"])}</h3>
<p class="b" style="font-size:9pt;line-height:1.48">{E(T["body"])}</p>{pts(T["points"])}</div>
</div>{foot(7, left=6.2)}</section>''')

# 8 specifications and the agent, named with the brokerage
p8 = BR['p8']
price_label = FACT_ROWS[0][0] if FACT_ROWS else 'Price'
rows = ''.join(f'<tr><th>{E(a)}</th><td>{E(b)}</td></tr>' for a, b in FACT_ROWS if a != price_label)
P.append(f'''<section class="page dark p8" id="p8"><div class="body">
<div class="copy" style="left:0;top:0;width:5.05in"><p class="lbl">Specifications</p><p class="from">From the listing</p>
<table class="spec"><tbody>{rows}</tbody></table></div>
<div class="copy" style="left:5.5in;top:0;width:3.9in">
<figure class="fig" style="position:relative;width:3.9in;height:2.45in">{img(p8["photo"], p8["pos"])}</figure>
<p class="lbl" style="margin-top:0.24in">Request a private showing</p>
<p class="who">{E(F["agent"])}</p>
<p class="co">{E(F["broker"])}</p>
<p class="em">{E(F["email"])}</p>
<p class="em">{E(F["phone"])}</p>
<div class="web"><div class="qrtile">{qr_svg()}</div><p class="url">{E(DOMAIN)}<small>{E(CTA)}</small></p></div>
</div>
<p class="fine">Listed by {E(F["agent"])}, {E(F["broker"])}. {E(FOOTER_NOTE)}</p>
</div>{foot(8, dark=True)}</section>''')

HTML = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>{E(NAME)} Brochure (11 x 8.5 in)</title>
<style>
{font_faces()}
{CSS}
</style></head><body>
{''.join(P)}
</body></html>
'''
TEXT = re.sub(r'<[^>]+>', ' ', HTML.split('</style>', 1)[1])
for bad, why in ((chr(0x2014), 'em dash'), ('!', 'exclamation mark')):
    if bad in TEXT:
        raise SystemExit(f'{why} in the copy')


def used():
    """Every photo the brochure and the table card place, for prep_photos.py."""
    return sorted(set(re.findall(r'data-photo="(p\d+)"', HTML)) | {DATA.get('print', {}).get('cardPhoto', 'p01')})


if __name__ == '__main__':
    OUT = os.environ.get('OUT_HTML', 'brochure.html')
    (HERE / OUT).write_text(HTML)
    print('wrote', HERE / OUT, len(HTML) // 1024, 'KB')
