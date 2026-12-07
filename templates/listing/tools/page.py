#!/usr/bin/env python3
"""The listing page (site-kit listing profile): site/index.html.

Lifted from the first listing build as shipped (design 4 "Dusk to Daylight", opening A+B: the film settles into a
framed window, the homes side by side, then the chapters, the lot explorer, specifications, gallery, the
agent and the showing form). Every fact and line comes from listing.json through tools/listing.py; the
look's CSS and script are in tools/look.py.
Words never sit on a photo: every full-bleed picture fades into its own ground and the words sit below it.
  python3 tools/page.py
"""
import html
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build  # noqa: E402
import look  # noqa: E402
from listing import (ALT, BIG, C, CHAPTERS, CTA, CTA_SHORT, DESIGN, EXPLORE, F, FACT_ROWS, FILM, GAL_H, HOMES,  # noqa: E402
                     INTRO, INTRO_2, MAILTO, NAME, OFFER_LABEL, PLACE, ROOT, SHOWING, SHOWN, SPECS, SYSTEMS, TAGLINE,
                     TEL, WITHHELD, AGENT_FIRST, guard, themed)

SITE = ROOT / 'site'
E = html.escape
ROMAN = ('I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII')
ORDER = DESIGN['order']
NUM = dict(zip([c for c in ORDER if c in C and C[c].get('numbered', True)], ROMAN))


def widths(n):
    return [w for w in (900, 1600, 2400) if (SITE / f'img/{n}-{w}.webp').exists()]


def srcset(n):
    return ', '.join(f'img/{n}-{w}.webp {w}w' for w in widths(n))


def size(n):
    from PIL import Image
    return Image.open(SITE / f'img/{n}-900.webp').size


def img(n, sizes='100vw', cls='', eager=False):
    assert n not in WITHHELD, n
    w, h = size(n)
    load = 'fetchpriority="high"' if eager else 'loading="lazy"'
    return (f'<img class="{cls}" src="img/{n}-900.webp" srcset="{srcset(n)}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="{E(ALT[n])}" {load} decoding="async" data-full="img/{n}-{widths(n)[-1]}.webp">')


def tour_img(n, sizes='100vw'):
    """The tour cover, as 109 shipped it (unquoted loading, data-big for the viewer)."""
    w, h = size(n)
    return (f'<img class="" src="img/{n}-900.webp" srcset="{srcset(n)}" sizes="{sizes}" width="{w}" height="{h}" alt="{E(ALT[n])}" '
            f'loading=lazy decoding="async" data-big="img/{n}-{widths(n)[-1]}.webp">')


def label(cid):
    return f'{NUM[cid]} · {E(C[cid]["label"])}' if cid in NUM else E(C[cid]['label'])


def pts(x):
    return ('<ul class="pts">' + ''.join(f'<li><span>{E(p)}</span></li>' for p in x['points']) + '</ul>') if x['points'] else ''


def loop(name, alt):
    """Poster + lazy loop. The script sets the source only when the clip is near the window."""
    return (f'<img src="film/{name}.jpg" alt="{E(alt)}" loading="lazy" decoding="async">'
            f'<video muted loop playsinline preload="none" aria-hidden="true" data-loop="film/{name}"></video>')


def frame_chapter(cid, media):
    """Outside, by day: the picture full width, the caption on stone beneath it."""
    x = C[cid]
    return f'''<section class="frame day fch" id="{cid}" data-tone="day" aria-labelledby="h-{cid}">
<div class="bgm">{media}</div>
<div class="words"><div class="cap rise"><div><p class="lbl">{label(cid)}</p><h2 class="disp" id="h-{cid}">{E(x["title"])}</h2></div>
<div><p>{E(x["body"])}</p>{pts(x)}</div></div></div>
</section>'''


def coda(ns, flip=False):
    w, a, b = ns
    return (f'<div class="coda{" flip" if flip else ""}" data-tone="day">{img(w, "(max-width:699px) 100vw, 58vw", "w")}'
            f'<div>{img(a, "(max-width:699px) 50vw, 40vw")}{img(b, "(max-width:699px) 50vw, 40vw")}</div></div><div class="gap" data-tone="day"></div>')


def plate(n, cls, sizes):
    return f'<figure class="mat {cls}">{img(n, sizes, "fade")}</figure>'


def caption(cid):
    x = C[cid]
    return (f'<div class="cc rise"><p class="lbl">{label(cid)}</p><h2 class="disp" id="h-{cid}">{E(x["title"])}</h2>'
            f'<p>{E(x["body"])}</p>{pts(x)}</div>')


def pair(ns):
    if not ns:
        return ''
    if len(ns) == 1:
        return f'<div class="pair"><div class="col solo">{plate(ns[0], "", "(max-width:699px) 75vw, 40vw")}</div></div>'
    sz = '(max-width:699px) 50vw, 40vw'
    left = ''.join(plate(n, '', sz) for n in ns[0::2])
    right = ''.join(plate(n, '', sz) for n in ns[1::2])
    return f'<div class="pair"><div class="col l">{left}</div><div class="col r">{right}</div></div>'


def day_chapter(cid, loopname=None, rev=False):
    """Inside, by day: a matted plate (or its loop), the caption, then the more photos as one offset pair."""
    x = C[cid]
    if loopname:
        lead = f'<figure class="mat hp"><div class="v">{loop(loopname, ALT[x["photo"]])}</div></figure>'
    else:
        lead = plate(x['photo'], 'hp', '(max-width:699px) 100vw, (max-width:1300px) 92vw, 1240px')
    inner = caption(cid) + lead if rev else lead + caption(cid)
    return f'''<section class="dayc {cid}{" rev" if rev else ""}" id="{cid}" data-tone="day" aria-labelledby="h-{cid}">
{inner}{pair(x["more"])}
</section>'''


def tour_chapter(cid):
    return f'''<section class="dayc tourc" id="{cid}" data-tone="day" aria-labelledby="h-{cid}">
<figure class="mat hp tp">{build.tour(tour_img, 'lbl tour-play')}</figure>{caption(cid)}
</section>'''


def systems():
    return f'''<section class="sys" id="systems" data-tone="day" aria-labelledby="h-sys">
<h2 class="lbl" id="h-sys">{E(SYSTEMS["heading"])}</h2><p class="t rise">{E(SYSTEMS["body"])}</p>
</section>'''


def specs():
    price_label = FACT_ROWS[0][0] if FACT_ROWS else 'Price'
    rows = ''.join(f'<tr><th scope="row">{E(a)}</th><td{" class=pv" if a == price_label else ""}>{E(b)}</td></tr>' for a, b in FACT_ROWS)
    return f'''<section class="specs" id="specs" data-tone="day" aria-labelledby="h-specs">
<div class="rise"><h2 class="disp" id="h-specs">Specifications</h2></div>
<table><caption class="lbl">From the listing</caption><tbody>{rows}</tbody></table>
</section>'''


def gallery_order():
    """Listing order, except a full-width slot (every third, from the first) only takes a large landscape
    photo: phone shots and tall photos move into the pairs."""
    xs = list(SHOWN)

    def wide_ok(n):
        w, h = size(n)
        return n in BIG and w > h
    for k in range(0, len(xs), 3):
        if not wide_ok(xs[k]):
            j = next((j for j in range(k + 1, len(xs)) if j % 3 and wide_ok(xs[j])), None)
            if j is None:
                j = next((j for j in range(k + 1, len(xs)) if wide_ok(xs[j])), None)
            if j is None:
                continue
            xs[k], xs[j] = xs[j], xs[k]
    return xs


def gallery():
    items = ''.join(f'<button type="button" aria-label="Open photo: {E(ALT[n])}">{img(n, "(max-width:1600px) 100vw, 1600px" if k % 3 == 0 else "(max-width:699px) 100vw, 50vw")}</button>'
                    for k, n in enumerate(gallery_order()))
    return f'''<section class="gal" id="gallery" data-tone="day" aria-labelledby="h-gal">
<h2 class="disp" id="h-gal">{E(GAL_H)}</h2>
<div class="grid">{items}</div>
</section>'''


def showing_form():
    """The showing request form (for-sale kit standard, Jake 2026-12-06). Posts to the kit's route,
    /api/inquire; that route sends nothing until listing.json inquiry.sendingApproved is set."""
    first = E(AGENT_FIRST)
    return f'''<section class="ask" id="showing" data-tone="dusk" aria-labelledby="h-ask">
<div class="askin"><div class="askhd"><p class="lbl">{E(SHOWING["label"])}</p><h2 class="disp" id="h-ask">{E(SHOWING["heading"])}</h2>
<p class="sub">{E(SHOWING["sub"])}</p></div>
<form class="askf" action="/api/inquire" method="post" novalidate>
<div class="fld"><label for="f-name">Full name</label><input id="f-name" name="name" autocomplete="name" required maxlength="120" aria-describedby="e-name"><p class="err" id="e-name" hidden></p></div>
<div class="fld"><label for="f-email">Email</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="200" aria-describedby="e-email"><p class="err" id="e-email" hidden></p></div>
<div class="fld"><label for="f-phone">Phone <span>(optional)</span></label><input id="f-phone" name="phone" type="tel" autocomplete="tel" maxlength="40"></div>
<div class="fld"><label for="f-times">Best days and times <span>(optional)</span></label><input id="f-times" name="times" maxlength="300"></div>
<fieldset class="fld wide"><legend>Are you working with a buyer\'s agent?</legend>
<div class="opts"><label class="opt"><input type="radio" name="agent" value="no"> No</label><label class="opt"><input type="radio" name="agent" value="yes"> Yes</label></div></fieldset>
<div class="fld wide agn" hidden><label for="f-agentName">Your agent\'s name <span>(optional)</span></label><input id="f-agentName" name="agentName" maxlength="120"></div>
<div class="fld wide"><label for="f-message">Anything {first} should know <span>(optional)</span></label><textarea id="f-message" name="message" rows="4" maxlength="3000"></textarea></div>
<div class="trap" aria-hidden="true"><label for="f-company">Company</label><input id="f-company" name="company" tabindex="-1" autocomplete="off"></div>
<input type="hidden" name="t" value=""><input type="hidden" name="via" value="">
<div class="send wide"><button class="btn" type="submit">{E(CTA_SHORT)}</button>
<p class="fine">Your details go only to {E(F["agent"])}, with a copy to you. <a href="/privacy">Privacy</a></p></div>
<p class="status wide" role="status" aria-live="polite" tabindex="-1"></p>
</form></div>
</section>'''


FILM_INNER = ('<picture><source media="(max-width: 699px)" srcset="film/hero-poster-phone.jpg">'
              '<img src="film/hero-poster.jpg" alt="{alt}" fetchpriority="high"></picture>'
              '<video muted loop playsinline autoplay preload="none" aria-hidden="true"></video>')


def bar():
    return (f'<div class="bar" role="region" aria-label="{E(CTA_SHORT)}"><span class="bn"><span class="bnm">{E(NAME)}</span>'
            f'<span class="bp">{F["price"]}</span></span><span class="acts"><a class="tl" href="{TEL}">Call</a>'
            f'<a href="#showing"><span class="pv">{E(CTA)}</span><span class="sv">{E(CTA_SHORT)}</span></a></span></div>')


def offer():
    return (f'<div class="offer"><p class="lbl">{E(OFFER_LABEL)}</p><p class="pr">{F["price"]}</p>'
            f'<a class="btn" href="#showing">{E(CTA)}</a></div>')


def tline():
    facts = ''.join(f'<li>{E(s)}</li>' for s in SPECS)
    return (f'<div class="tline rise"><div><p class="disp line">{E(PLACE)}</p>'
            f'<ul class="facts" aria-label="Key facts">{facts}</ul></div>{offer()}</div>')


def opening():
    """The film fills the window, then settles into a framed window as the page moves on, with the name,
    place, key facts and price beneath it; then the homes side by side (when listing.json names them)."""
    fi = FILM_INNER.format(alt=E(ALT[FILM['heroAltPhoto']]))
    out = f'''<section class="film fif" id="title" data-tone="dusk" aria-labelledby="h-title">
<div class="stick"><div class="win" data-hero>{fi}{look.PAUSE}{bar()}</div>
<div class="fwords"><h1 id="h-title">{E(NAME)}</h1>{tline()}</div>
</div>
</section>'''
    if HOMES:
        figs = ''.join(f'''
<figure class="rise"><div class="ph">{img(h['photo'], '(max-width:699px) 100vw, 46vw')}</div><figcaption><p class="nm2">{E(h['name'])}</p><p class="fl">{E(h['line'])}</p></figcaption></figure>'''
                       for h in HOMES)
        out += f'''
<section class="homes ab" data-tone="dusk" aria-labelledby="h-two">
<h2 class="disp hd rise" id="h-two">{E(TAGLINE)}</h2>
<div class="two">{figs}
</div>
</section>'''
    return out


def aerial():
    """Tap to explore: a real drone photo with outlines on what the photo shows (never lot lines)."""
    x = EXPLORE
    gw, gh = x['grid']
    shapes, marks, items = [], [], []
    for i, p in enumerate(x['points'], 1):
        k, name, text, (mx, my), g = p['id'], p['name'], p['text'], p['marker'], p['outline']
        shapes.append(f'<g class="ol" data-k="{k}"><path d="{g}" pathLength="1"/></g>')
        marks.append(f'<button type="button" class="pt" data-k="{k}" aria-pressed="false" aria-label="{E(name)}" '
                     f'style="left:{mx / (gw / 100):.2f}%;top:{my / (gh / 100):.2f}%"><span aria-hidden="true">{i}</span></button>')
        items.append(f'<li data-k="{k}"><button type="button" data-k="{k}" aria-pressed="false">'
                     f'<span class="n" aria-hidden="true">{i}</span><span class="t"><b>{E(name)}</b><span>{E(text)}</span></span></button></li>')
    return f"""<section class="aer" id="explore" data-tone="day" aria-labelledby="h-aer">
<div class="hd rise"><p class="lbl">{E(x['label'])}</p><h2 class="disp" id="h-aer">{E(x['title'])}</h2></div>
<div class="aerwrap rise"><div class="aerscroll"><div class="aerbox">
{img(x['photo'], f'(max-width:699px) 960px, {gw}px')}
<svg viewBox="0 0 {gw} {gh}" preserveAspectRatio="none" aria-hidden="true" focusable="false">{''.join(shapes)}</svg>
{''.join(marks)}
</div></div>
<p class="aerhint">{E(x['hint'])}</p></div>
<p class="aernow" aria-live="polite" role="status">{E(x['prompt'])}</p>
<ol class="aerlist" aria-label="What the photo shows">{''.join(items)}</ol>
<p class="src">{E(x['note'])}</p>
</section>"""


def chapter(cid):
    if cid == 'systems':
        return systems()
    x = C[cid]
    layout = x.get('layout', 'plate')
    if layout == 'tour':
        return tour_chapter(cid)
    if layout == 'frame':
        media = loop(x['loop'], ALT[x['photo']]) if x.get('loop') else img(x['photo'], '100vw')
        out = frame_chapter(cid, media)
        if x.get('coda'):
            out += '\n' + coda(tuple(x['more']))
        return out
    return day_chapter(cid, x.get('loop'), rev=bool(x.get('rev')))


def page():
    if HOMES:   # the headline already sits in the opening
        intro = (f'<section class="intro" id="intro" data-tone="dusk" aria-label="About the property">\n'
                 f'<p class="disp lead rise">{E(INTRO)}</p><p class="sub">{E(INTRO_2)}</p>\n</section>')
    else:
        intro = (f'<section class="intro" id="intro" data-tone="dusk" aria-labelledby="h-intro">\n'
                 f'<h2 class="disp th rise" id="h-intro">{E(TAGLINE)}</h2><p class="disp lead rise">{E(INTRO)}</p><p class="sub">{E(INTRO_2)}</p>\n</section>')
    after = EXPLORE.get('after') if EXPLORE else None
    chapters = '\n'.join(chapter(k) + (('\n' + aerial()) if k == after else '') for k in ORDER)
    js = look.SCRIPT.replace('TOUR_JS', build.TOUR_JS + look.FIF_JS)
    if EXPLORE:
        js = js.replace('(()=>{', '(()=>{' + look.AER_JS.replace('Choose a number on the photo, or pick from the list below.', EXPLORE['prompt']), 1)
    js = (js.replace('%%film_version%%', FILM.get('version', '1')).replace('%%agent_first%%', AGENT_FIRST)
          .replace('%%phone%%', F['phone']))
    wide = ' class="wide"'
    nav = ''.join(f'<a{wide if n.get("wide") else ""} href="{E(n["href"])}">{E(n["label"])}</a>' for n in DESIGN['nav'])
    body = f'''<body data-tone="dusk">
<header class="top"><a class="nm" href="#title">{E(NAME)}</a>
<nav aria-label="Sections">{nav}</nav></header>
<main>
{opening()}
{intro}
{chapters}
{specs()}
{gallery()}
<section class="frame dusk inq" id="inquire" data-tone="dusk" aria-labelledby="h-inq">
<div class="bgm">{loop(FILM['inquireLoop'], ALT[FILM['inquireAltPhoto']])}</div>
<div class="words"><div class="agent rise"><div><p class="lbl" id="h-inq">Inquire</p><h2 class="disp who">{E(F["agent"])}</h2><p class="co">{E(F["broker"])}</p>
<a class="em" href="{MAILTO}">{E(F["email"])}</a><a class="em" href="{TEL}">Call {E(F["phone"])}</a></div>
<a class="btn" href="#showing">{E(CTA)}</a></div></div>
</section>
{showing_form()}
</main>
<footer>{build.footer_lines()}</footer>
{look.LIGHTBOX}{js}
</body></html>'''
    css = look.CSS + look.CSS_A + look.CSS_B + '.homes.ab{padding-top:clamp(40px,6vh,90px)}'
    if EXPLORE:
        css += look.CSS_AERIAL
    fonts = (look.FONTS.replace('d4-newsreader-latin.woff2', DESIGN['fonts']['serif']['file'])
             .replace('d4-instrument-sans-var.woff2', DESIGN['fonts']['sans']['file']))
    return build.head(fonts, themed(css), DESIGN['colors']['dusk']) + '\n' + body


if __name__ == '__main__':
    out = page()
    guard(out, 'index.html')
    SITE.mkdir(exist_ok=True)
    (SITE / 'index.html').write_text(out)
    print('wrote', SITE / 'index.html', len(out), 'bytes')
