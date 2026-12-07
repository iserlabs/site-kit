#!/usr/bin/env python3
"""The agent's launch kit: one private page on the site, hidden from search (site-kit listing profile,
lifted from the first listing build, which answered an agent's "This is a lot to take in! Where do you think we should
start?" with a day-by-day plan first, each step one tap from its file, then the files).
Writes site/kit/<kit.slug>/ (tools/build.sh copies it into live/). The kit slug in listing.json never changes.
Every word comes from listing.json (kit.plan, kit.reels, kit.carousel captions, kit.sourcesNote) and the
deliverables built from it.
  python3 tools/kit.py
"""
import html
import pathlib
import re
import shutil
import sys
import zipfile

from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from kit_look import KIT_CSS  # noqa: E402
from listing import DATA, F, KIT, LEGAL, NAME, ROOT, SITE, TOWN, URL, DOMAIN, fill, themed  # noqa: E402

DEL = ROOT / 'deliverables'
SLUG = KIT['slug']
LSLUG = DATA['listing']['slug']
OUT = ROOT / 'site/kit' / SLUG
BASE = URL
P = f'/kit/{SLUG}/'
E = html.escape
FH = LEGAL['fairHousingUrl']
FORM = LEGAL.get('openHouseFormUrl')   # NY 19 NYCRR 175.29(d): the 175.28 disclosure form must be available at open houses
WORDS = ('zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve')

if OUT.exists():
    shutil.rmtree(OUT)
(OUT / 'img').mkdir(parents=True)


def need(p):
    assert p.exists(), f'missing deliverable: {p.relative_to(ROOT)} (build it first: see README, the kit steps)'
    return p


REELS = [(r['key'], r['title'], r['label']) for r in KIT['reels']]
REEL_FILE = {r['key']: r['file'] for r in KIT['reels']}
FILES = {
    f'{LSLUG}-brochure.pdf': need(DEL / f'brochure/{NAME} Brochure (11 x 8.5 in).pdf'),
    f'{LSLUG}-brochure-print-shop.pdf': need(DEL / f'brochure/{NAME} Brochure, print shop file with 0.125 in bleed (11.25 x 8.75 in).pdf'),
    'sign-rider-24x6.pdf': need(DEL / f'print/{LSLUG}-sign-rider-24x6.pdf'),
    'table-card-5x7.pdf': need(DEL / f'print/{LSLUG}-table-card-5x7.pdf'),
    'qr-sign-rider.svg': DEL / 'qr/qr-s.svg', 'qr-sign-rider.png': DEL / 'qr/qr-s.png',
    'qr-table-card.svg': DEL / 'qr/qr-t.svg', 'qr-table-card.png': DEL / 'qr/qr-t.png',
    'qr-brochure.svg': DEL / 'qr/qr-b.svg', 'qr-brochure.png': DEL / 'qr/qr-b.png',
    'agent-email.html': DEL / 'letterhead/launch-email.html',
    'agent-email.txt': DEL / 'letterhead/launch-email.txt',
}
for s, _, _ in REELS:
    FILES[f'reel-{s}.mp4'] = need(DEL / f'social/reels/{REEL_FILE[s]}.mp4')
CAROUSEL = sorted((DEL / 'social/carousel').glob('*.jpg'))
assert len(CAROUSEL) == 6, CAROUSEL
for i, src in enumerate(CAROUSEL, 1):
    FILES[f'carousel-{i}.jpg'] = src
for name, src in FILES.items():
    shutil.copyfile(need(src), OUT / name)


def shrink(src, name, width, max_ratio=None):
    im = Image.open(need(src)).convert('RGB')
    if max_ratio and im.height > im.width * max_ratio:   # keep only the top of a very tall capture
        im = im.crop((0, 0, im.width, round(im.width * max_ratio)))
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(OUT / 'img' / name, 'JPEG', quality=82, optimize=True, progressive=True)
    return im.size


SIZES = {
    'brochure-cover.jpg': shrink(DEL / 'brochure/page-1.png', 'brochure-cover.jpg', 1200),
    # the trimmed previews: the -full ones carry the printer's crop marks and slug line
    'sign-rider.jpg': shrink(DEL / f'print/previews/{LSLUG}-sign-rider-24x6-trim.png', 'sign-rider.jpg', 1200),
    'table-card.jpg': shrink(DEL / f'print/previews/{LSLUG}-table-card-5x7-trim.png', 'table-card.jpg', 900),
    # the top of the email only: the whole capture ran 2.5 phone screens before its buttons
    'email-preview.jpg': shrink(DEL / 'letterhead/previews/launch-email-375-light.png', 'email-preview.jpg', 750, max_ratio=1.45),
}
# plan-row pictures: real photos, because a print piece shrunk to a thumbnail is lettering nobody can read
for key, photo in KIT.get('thumbs', {}).items():
    SIZES[f'thumb-{key}.jpg'] = shrink(ROOT / f'site/img/{photo}-900.webp', f'thumb-{key}.jpg', 360)
for s, _, _ in REELS:
    SIZES[f'reel-{s}.jpg'] = shrink(DEL / f'social/reels/{REEL_FILE[s]}-poster.jpg', f'reel-{s}.jpg', 600)
for i, src in enumerate(CAROUSEL, 1):   # shown at full size, so press-and-hold on an iPhone saves the real file
    SIZES[f'carousel-{i}.jpg'] = Image.open(src).size

# Captions, word for word from listing.json (drafts for the agent to edit).
CAPS = {r['key']: fill(r['caption']).strip() for r in KIT['reels']}
CAPS['carousel'] = fill(KIT['carousel']['caption']).strip()
SUBJECT = re.search(r'Subject: (.*)', need(DEL / 'letterhead/subject.txt').read_text()).group(1).strip()

ZIP = f'{LSLUG}-launch-kit.zip'
with zipfile.ZipFile(OUT / ZIP, 'w', zipfile.ZIP_STORED) as z:
    for name in FILES:
        if not name.endswith('-print-shop.pdf'):
            z.write(OUT / name, f'{NAME} launch kit/{name}')
    z.writestr(f'{NAME} launch kit/captions.txt', '\n\n'.join(
        f'{t.upper()}\n\n{CAPS[s]}' for s, t, _ in REELS) + f'\n\nCAROUSEL\n\n{CAPS["carousel"]}\n')


def mb(name):
    n = (OUT / name).stat().st_size
    return f'{n / 1e6:.1f} MB' if n >= 1e6 else f'{max(1, round(n / 1e3))} KB'


def pic(name, alt, cls='', full=False):
    w, h = SIZES[name]
    c = f' class="{cls}"' if cls else ''
    src = f'{P}{name}' if full else f'{P}img/{name}'
    return f'<img src="{src}" width="{w}" height="{h}" alt="{E(alt)}" loading="lazy" decoding="async"{c}>'


def dl(name, label, cls='btn', aria=None, size=True):
    sz = f' <span>{mb(name)}</span>' if size else ''   # the heading above names the piece; aria kept for call sites, unused
    return f'<a class="{cls}" href="{P}{name}" download>{E(label)}{sz}</a>'


def cap_block(key):
    cid = f'cap-{key}'
    parts = []
    for x in CAPS[key].split('\n\n'):
        if all(w.startswith('#') for w in x.split()):   # a hashtag line is a list, one tag a chip, so no tag is left alone on a line
            parts.append('<ul class="tags">' + ''.join(f'<li>{E(w)}</li>' for w in x.split()) + '</ul>')
        else:
            h, sep, t = x.rpartition(' ')   # last two words stay together on screen (hyphens too); the copied text is data-text
            h2, sep2, t2 = h.rpartition(' ')
            tail = f'{t2} {t}'
            body = (E(h2) + sep2 + f'<span class="nw">{E(tail)}</span>') if sep and len(tail) < 24 and '\n' not in tail else E(x)
            body = re.sub(r'(?<![\w-])(\w[\w.]*-[\w-]+)', r'<span class="nw">\1</span>', body)   # a hyphenated word never splits across lines
            parts.append(f'<p class="cpp">{body}</p>')
    return (f'<div class="cap"><div class="cap-t" id="{cid}" data-text="{E(CAPS[key])}">{"".join(parts)}</div>'
            f'<button type="button" class="btn ghost" data-copy="{cid}" aria-live="polite">Copy caption</button></div>')


# The plan: day count from whenever the agent starts (Jake 2026-12-06), each step names its piece and links to it.
PLAN = [(s['day'], fill(s['what']), fill(s['why']), s.get('href'), s.get('piece')) for s in KIT['plan']]


def save_btn(name, label, cls='btn', size=True):
    """Downloads on a computer; on an iPhone kit.js opens the share sheet, where Save Video puts it in Photos."""
    sz = f' <span>{mb(name)}</span>' if size else ''
    return f'<a class="{cls}" href="{P}{name}" download data-share="{P}{name}">{E(label)}{sz}</a>'


# Each plan row carries its own picture and its first file.
G = 'btn ghost'


def quick(q):
    if not q:
        return ''
    if q['kind'] == 'email':
        return f'<a class="{G}" href="{P}agent-email" target="_blank" rel="noopener">{E(q["label"])}</a>'
    if q['kind'] == 'reel':
        return save_btn(f'reel-{REELS[q["reel"] - 1][0]}.mp4', q['label'], G, size=False)
    return dl(q['file'], q['label'], G, size=False)


def thumb(t):
    if not t:
        return None
    if t.startswith('reel-') and not t.endswith('.jpg'):
        return (f'reel-{REELS[int(t.split("-")[1]) - 1][0]}.jpg', False)
    if t.startswith('carousel-'):
        return (t if t.endswith('.jpg') else t + '.jpg', True)
    return (t, False)


QUICK = [quick(s.get('quick')) for s in KIT['plan']]
THUMB = [thumb(s.get('thumb')) for s in KIT['plan']]


def plan_html():
    rows = []
    for i, (day, what, why, href, piece) in enumerate(PLAN):
        th = pic(THUMB[i][0], '', 'pt', full=THUMB[i][1]) if THUMB[i] else '<span class="pt none"></span>'
        more = f'<a class="more" href="{href}">{E(piece)} details</a>' if href else ''
        acts = f'<div class="row acts">{QUICK[i]}{more}</div>' if (QUICK[i] or more) else ''
        rows.append(f'<li class="step" id="step-{i + 1}" data-i="{i}">{th}<div class="sb"><p class="day">{E(day)}</p><h3>{E(what)}</h3>'
                    f'<div class="sx"><p>{why}</p>{acts}</div></div>'
                    f'<button type="button" class="tick" aria-pressed="false"><span class="tl">Mark done</span><span class="vh">: {E(day)}</span></button></li>')
    return '<ol class="plan">' + ''.join(rows) + '</ol>'


N = len(PLAN)
FIRST = f'{PLAN[0][0]}, {PLAN[0][1]}'
CREDIT = SITE['credit'].get('kitLine', SITE['credit']['text'])
FORM_BTN = f'<a class="btn ghost" href="{FORM}" rel="noopener">Disclosure form</a>' if FORM else ''

page = f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Launch kit · {NAME}</title><meta name="robots" content="noindex, nofollow"><meta name="description" content="Launch kit for {NAME}, {TOWN}: a two-week plan with the agent email, brochure, Reels, carousel, sign rider and table card.">
<meta property="og:title" content="Launch kit · {NAME}"><meta property="og:image" content="{BASE}/og.jpg"><meta property="og:description" content="A two-week plan with every file ready to download, copy and post."><meta name="referrer" content="no-referrer">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><meta name="color-scheme" content="light">
<style>
{themed(KIT_CSS)}</style></head>
<body>
<header><div class="w">
<p class="k">{NAME} · {TOWN}</p>
<h1>{NAME} launch kit</h1>
<p>Start with the plan: {WORDS[N]} steps over two weeks, each one tap from its file. Tick each step when it is done; this page remembers on this device. The captions are drafts, so change anything you like.</p>
<div class="prog"><div class="bar" aria-hidden="true"><i></i></div><b class="pc" aria-live="polite">0 of {N} done</b></div>
<p class="nx" id="nx">Next: <b>{E(FIRST)}</b></p>
<div class="row"><a class="btn gold" id="next" href="#step-1" aria-describedby="nx">Next step</a>{dl(ZIP, 'Download the kit (zip)', 'btn ghost light')}</div>
<p class="zipnote">The zip holds every file except the print shop brochure.</p>
</div></header>
<main>
<section class="first" id="plan" aria-labelledby="h-plan"><h2 id="h-plan">Where to start</h2>
<p class="lede">Day 1 is whichever day you begin.</p>
{plan_html()}
<p class="src">{E(KIT['sourcesNote'])}</p></section>

<section id="em" aria-labelledby="h-em"><h2 id="h-em">Email to agents</h2>
<p class="lede">An announcement of the house and its website for your agent list. Open it on a computer, select all, copy, and paste it into a new email from your own account. Attach the brochure.</p>
<div class="two">{pic('email-preview.jpg', 'The top of the agent email as it looks on a phone', 'tall')}
<div class="first-m"><div class="row"><a class="btn" href="{P}agent-email" target="_blank" rel="noopener">Open the email</a>{dl('agent-email.txt', 'Plain text', 'btn ghost')}{dl(f'{LSLUG}-brochure.pdf', 'Brochure to attach (PDF)', 'btn ghost')}</div>
<div class="cap"><p class="meta" style="margin:0 0 4px">Subject line</p><p class="cap-t" id="subj">{E(SUBJECT)}</p><button type="button" class="btn ghost" data-copy="subj" aria-live="polite">Copy subject</button></div></div></div></section>

<section id="brochure" aria-labelledby="h-br"><h2 id="h-br">The brochure</h2>
<p class="lede">Eight pages, 11 by 8.5 inches, the photos running to the edge of the page. Email the first file. For printed copies, send a print shop the second: it carries the extra eighth of an inch they trim away.</p>
<div class="two">{pic('brochure-cover.jpg', 'The brochure cover')}
<div><div class="row">{dl(f'{LSLUG}-brochure.pdf', 'Download the brochure (PDF)')}{dl(f'{LSLUG}-brochure-print-shop.pdf', 'Print shop file (PDF)', 'btn ghost')}</div></div></div></section>

<section id="reels" aria-labelledby="h-re"><h2 id="h-re">{WORDS[len(REELS)].capitalize()} Reels</h2>
<p class="lede">Vertical films for Instagram and Facebook. Download one, then post it with its caption.</p>
<p class="tip">On an iPhone, tap Save, then Save Video in the menu that opens, and the Reel lands in Photos. If Save Video is not offered, it goes to the Files app instead: open it there, tap Share, then Save Video. The Reels have no sound, so pick a track in Instagram when you post.</p>
<div class="reels">{"".join(f"""<div class="reel" id="reel-{k}">{pic(f'reel-{s}.jpg', f'First frame of the Reel: {t}')}<div class="reel-b"><h3><span class="n">{E(r)}</span>{E(t)}</h3>
<div class="row">{save_btn(f'reel-{s}.mp4', 'Save', 'btn ghost')}</div></div>{cap_block(s)}</div>""" for k, (s, t, r) in enumerate(REELS, 1))}</div></section>

<section id="carousel" aria-labelledby="h-ca"><h2 id="h-ca">Six-photo carousel</h2>
<p class="lede">Post these six photos together, in this order, with the caption below.</p>
<p class="tip">On an iPhone, press and hold each photo, then tap Save to Photos. On a computer, use the buttons.</p>
<div class="grid6">{"".join(pic(f'carousel-{i}.jpg', f'Carousel photo {i} of 6', full=True) for i in range(1, 7))}</div>
<div class="row">{"".join(dl(f'carousel-{i}.jpg', f'Photo {i}', 'btn ghost', aria=f'Download carousel photo {i}') for i in range(1, 7))}</div>
{cap_block('carousel')}</section>

<section id="print" aria-labelledby="h-pr"><h2 id="h-pr">Sign rider and table card</h2>
<p class="lede">Print-ready PDFs, each with its own QR code to the site.</p>
<p class="tip">For a print shop, send these two and the brochure’s print shop file. Each one carries trim marks and an eighth of an inch of extra image past the edge, so ask the shop to trim to the marks. Printing the table card at home: print at actual size (100%), not scaled to fit, and cut on the marks.</p>
<div class="two"><div class="item">{pic('sign-rider.jpg', 'The sign rider, 24 by 6 inches, with its QR code')}<h3>Sign rider, 24 by 6 inches</h3>
<div class="row">{dl('sign-rider-24x6.pdf', 'Download (PDF)', aria='Download the sign rider PDF')}</div></div>
<div class="item">{pic('table-card.jpg', 'The table card, 5 by 7 inches, with its QR code', 'card-img')}<h3>Table card, 5 by 7 inches</h3>
<div class="row">{dl('table-card-5x7.pdf', 'Download (PDF)', 'btn ghost', aria='Download the table card PDF')}<a class="btn ghost" href="{FH}" rel="noopener">Fair Housing Notice</a>{FORM_BTN}</div></div></div></section>

<section id="qr" aria-labelledby="h-qr"><h2 id="h-qr">QR codes on their own</h2>
<p class="lede">For anything else you print. SVG stays sharp at any size; PNG works&nbsp;everywhere.</p>
<div class="qr">{"".join(f"""<div class="item"><img src="{P}{n}.png" width="160" height="160" alt="QR code for the {E(t.lower())}" loading="lazy"><h3>{E(t)}</h3>
<div class="row">{dl(f'{n}.svg', 'SVG', 'btn ghost', aria=f'{t} QR code, SVG', size=False)}{dl(f'{n}.png', 'PNG', 'btn ghost', aria=f'{t} QR code, PNG', size=False)}</div></div>""" for n, t in (('qr-sign-rider', 'Sign rider'), ('qr-table-card', 'Table card'), ('qr-brochure', 'Brochure')))}</div></section>

<footer class="note"><p style="text-wrap:balance">A private page for {E(F["agent"])}, hidden from search. {E(CREDIT)} for {DOMAIN}.</p><p><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p></footer>
</main>
<script src="{P}kit.js"></script>
</body></html>
'''
for bad in (chr(0x2014), chr(0x2013), chr(33)):
    assert bad not in re.sub(r'<script.*?</script>|<style.*?</style>|<!doctype html>', '', page, flags=re.S), f'banned character {bad!r}'
(OUT / 'index.html').write_text(page)
(OUT / 'kit.js').write_text((ROOT / 'tools/kit.js').read_text().replace('%%storage_key%%', KIT.get('storageKey', f'kit-{LSLUG}-done')))
total = sum(f.stat().st_size for f in OUT.rglob('*') if f.is_file())
print(f'kit: {OUT.relative_to(ROOT)}  {len(FILES)} files + zip {mb(ZIP)}  total {total / 1e6:.1f} MB')
print(f'url: {BASE}/kit/{SLUG}')
