"""Build the agent launch email and the reusable letterhead template (site-kit listing profile).

Run:  python3 deliverables/letterhead/build.py
Then: node deliverables/letterhead/shot.mjs        (renders previews/)

Writes launch-email.html, launch-email.txt, subject.txt, letterhead-template.html and the email's
pictures in img/ next to this file. Every word comes from listing.json (email, facts, copy). Nothing is
invented here: a fact nobody confirmed shows as "Unknown: ...", which the check below refuses to ship.

Built to survive the agent pasting it into their own Gmail compose window, which drops the <style> block,
every class and the web fonts. So nothing here depends on them: all layout is tables and inline styles,
the side padding works at 375 px and 600 px without a media query, the fonts fall back to Georgia and
Arial, and there is no hidden preview text (a paste can turn hidden text visible).

Images: img/<name>.jpg must be hosted at https://<domain>/mail/kit/<name>.jpg before the email goes out
(tools/build.sh copies them there). Fonts load from https://<domain>/fonts/.
"""
import html
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
sys.path.insert(0, str(ROOT / 'deliverables'))
from listing import AGENT_FIRST, ALT, DATA, DESIGN, DOMAIN, F, MAILTO, PLACE, TAGLINE, TEL, URL, colors, fill  # noqa: E402

E = DATA['email']
BASE = URL
SITE = BASE
SITE_LABEL = DOMAIN
IMG = BASE + '/mail/kit'
PICS = E.get('images') or []
IMAGES = {i['name']: (i.get('alt') or ALT.get(i['photo'], '')) for i in PICS}
EMAIL = F['email']
PHONE = F['phone']
NAME = F['name']
TOWN = F['town']

SUBJECT = fill(E['subject'])
assert len(SUBJECT) < 70, len(SUBJECT)

# Brand: the site's colors. Dusk header and footer, stone paper inside.
K = colors()
CHAR, STONE, INK, SLATE = K['dusk'], K['stone'], K['ink'], K['slate']
GOLD_DARK, GOLD_LIGHT = K['gold'], K['goldText']
RULE, FOOT = K.get('mailRule', '#d9d1c3'), K.get('mailFoot', '#c9c4bb')
BACK, FAINT = K.get('mailBack', '#e4dfd6'), K.get('mailFaint', '#9a968f')
FONTS = DESIGN['fonts']
SERIF = f"'{FONTS['serif']['family']}', Georgia, 'Times New Roman', serif"
SANS = f"'{FONTS['sans']['family']}', Arial, Helvetica, sans-serif"
PAD = 28                                             # one side padding that reads well at 375 and 600
COL = 600 - 2 * PAD                                  # body column width, 544

P = f"margin:0 0 18px 0;font-family:{SANS};font-size:16px;line-height:26px;color:{INK};"
LINK = f"color:{GOLD_LIGHT};text-decoration:underline;"
NOWRAP = 'white-space:nowrap;'
NOBREAK = E.get('nobreak') or []


def nb(s):
    return f'<span style="{NOWRAP}">{s}</span>'


def keep(s):
    """Holds each listing.json email.nobreak phrase on one line."""
    for w in NOBREAK:
        s = s.replace(w, nb(w))
    return s


FACTS = [tuple(fill(r)) for r in E['factRows']]
OPEN = fill(E['open'])
TOUR = fill(E['tour'])
HOUSES = fill(E['houses'])
TRAIN = fill(E.get('train') or '')
ASK = fill(E['ask'])
CAPTION = fill(E.get('photoCaption') or '')
BUTTON = E.get('button', 'Book a private showing')


def head(title):
    return f"""<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>{title}</title>
<style>
@font-face{{font-family:'{FONTS['serif']['family']}';src:url({BASE}/fonts/{FONTS['serif']['file']}) format('woff2');font-weight:{FONTS['serif'].get('weight', '400')};font-style:normal}}
@font-face{{font-family:'{FONTS['sans']['family']}';src:url({BASE}/fonts/{FONTS['sans']['file']}) format('woff2');font-weight:{FONTS['sans'].get('weight', '400')};font-style:normal}}
body{{margin:0;padding:0;width:100%!important;-webkit-text-size-adjust:100%;}}
</style>
</head>
"""


def shell(title, body_html):
    """The letterhead: dusk header with the name, the first email picture, a stone body slot, dusk footer.
    Every style is inline so it survives a paste into Gmail."""
    lead = PICS[0]['name'] if PICS else None
    photo = (f"""<!-- One photo from the site, no words on it -->
<tr><td bgcolor="{CHAR}" style="background-color:{CHAR};padding:0;line-height:0;font-size:0;">
  <a href="{SITE}"><img src="{IMG}/{lead}" width="600" alt="{html.escape(IMAGES[lead])}" style="width:100%;max-width:600px;height:auto;display:block;border:0;"></a>
</td></tr>
""" if lead else '')
    return head(title) + f"""<body style="margin:0;padding:0;background-color:{BACK};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{BACK}" style="background-color:{BACK};">
<tr><td align="center" style="padding:16px 8px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;width:100%;">

<!-- Header: the house's name on charcoal -->
<tr><td bgcolor="{CHAR}" style="background-color:{CHAR};padding:28px {PAD}px 24px {PAD}px;">
  <div style="font-family:{SANS};font-size:11px;line-height:16px;letter-spacing:2.6px;text-transform:uppercase;color:{GOLD_DARK};">{html.escape(PLACE)}</div>
  <div style="font-family:{SERIF};font-weight:300;font-size:30px;line-height:38px;color:{STONE};padding-top:6px;"><a href="{SITE}" style="color:{STONE};text-decoration:none;">{NAME}</a></div>
</td></tr>

{photo}
<!-- Body slot -->
<tr><td bgcolor="{STONE}" style="background-color:{STONE};padding:36px {PAD}px 20px {PAD}px;">
{body_html}
</td></tr>

<!-- Footer: the agent, on charcoal -->
<tr><td bgcolor="{CHAR}" style="background-color:{CHAR};padding:28px {PAD}px 28px {PAD}px;">
  <div style="font-family:{SERIF};font-weight:300;font-size:22px;line-height:28px;color:{STONE};">{F['agent']}</div>
  <div style="font-family:{SANS};font-size:11px;line-height:18px;letter-spacing:2.2px;text-transform:uppercase;color:{GOLD_DARK};padding-top:6px;">{F['broker']}</div>
  <div style="font-family:{SANS};font-size:15px;line-height:25px;color:{FOOT};padding-top:14px;">
    <a href="mailto:{EMAIL}" style="color:{STONE};text-decoration:underline;word-break:break-all;">{EMAIL}</a><br>
    <a href="{TEL}" style="color:{STONE};text-decoration:none;">{PHONE}</a><br>
    <a href="{SITE}" style="color:{STONE};text-decoration:underline;">{SITE_LABEL}</a>
  </div>
  <div style="font-family:{SANS};font-size:12px;line-height:18px;color:{FAINT};padding-top:18px;">{NAME}, {html.escape(F['place'])}</div>
  <div style="font-family:{SANS};font-size:10px;line-height:15px;letter-spacing:1.4px;text-transform:uppercase;color:{FAINT};padding-top:10px;">Equal Housing Opportunity</div>
</td></tr>

</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>
"""


def facts_table():
    rows = []
    for i, (k, v) in enumerate(FACTS):
        last = i == len(FACTS) - 1
        top = f'border-top:1px solid {GOLD_LIGHT if i == 0 else RULE};'
        bot = f'border-bottom:1px solid {GOLD_LIGHT};' if last else ''
        val = (f"font-family:{SERIF};font-size:22px;line-height:28px;color:{INK};" if last else
               f"font-family:{SANS};font-size:16px;line-height:22px;color:{INK};")
        rows.append(
            f'<tr><td width="40%" style="{top}{bot}padding:10px 10px 10px 0;font-family:{SANS};font-size:11px;'
            f'line-height:16px;letter-spacing:1.6px;text-transform:uppercase;color:{SLATE};{NOWRAP}'
            f'vertical-align:middle;">{k}</td>'
            f'<td style="{top}{bot}padding:10px 0;{val}vertical-align:middle;">{html.escape(v)}</td></tr>')
    return ('<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
            'style="margin:4px 0 26px 0;">' + ''.join(rows) + '</table>')


def para(s):
    """Copy to email HTML: the site address becomes the link, phrases stay whole, apostrophes curl."""
    s = html.escape(s, quote=False).replace("'", '&rsquo;')
    s = s.replace(DOMAIN, f'<a href="{SITE}" style="{LINK}">{SITE_LABEL}</a>', 1)
    return keep(s)


def p(s, last=False):
    style = P if not last else P.replace('margin:0 0 18px 0', 'margin:0 0 4px 0')
    return f'  <p style="{style}">{s}</p>'


def second_photo():
    """The second picture (both homes in one frame, on 109), so the point of the email is seen."""
    if len(PICS) < 2:
        return None
    n = PICS[1]['name']
    cap = (f'<tr><td style="padding:10px 0 0 0;font-family:{SANS};font-size:13px;line-height:19px;color:{SLATE};">'
           f'{html.escape(CAPTION)}</td></tr>' if CAPTION else '')
    return (f'  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 24px 0;"><tr>'
            f'<td style="padding:0;line-height:0;font-size:0;"><a href="{SITE}"><img src="{IMG}/{n}" width="{COL}" '
            f'alt="{html.escape(IMAGES[n])}" style="width:100%;max-width:{COL}px;height:auto;display:block;border:0;"></a></td></tr>'
            f'{cap}</table>')


BODY = '\n'.join(x for x in [
    f'  <h1 style="margin:0 0 22px 0;font-family:{SERIF};font-weight:300;font-size:30px;line-height:36px;color:{INK};">{keep(html.escape(TAGLINE))}</h1>',
    p('Hello,'),
    p(para(OPEN)),
    p(para(TOUR)),
    second_photo(),
    p(para(HOUSES)),
    facts_table(),
    p(para(TRAIN)) if TRAIN else None,
    p(para(ASK)),
    # One ask, as a button that opens a new email to the agent with the subject filled in.
    f'  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 26px 0;"><tr>'
    f'<td bgcolor="{CHAR}" style="background-color:{CHAR};">'
    f'<a href="{MAILTO}" style="display:inline-block;padding:15px 24px;font-family:{SANS};font-size:12px;line-height:16px;'
    f'letter-spacing:2.2px;text-transform:uppercase;color:{STONE};text-decoration:none;">{html.escape(BUTTON)}</a></td></tr></table>',
    p(AGENT_FIRST, last=True),
] if x)

TEXT = '\n\n'.join(x for x in [
    TAGLINE, 'Hello,', OPEN.replace(DOMAIN, f'{SITE_LABEL} ({SITE})', 1), TOUR, HOUSES,
    '\n'.join(f'{k}: {v}' for k, v in FACTS), TRAIN, ASK, f'{BUTTON}: {EMAIL}', AGENT_FIRST,
] if x) + f"""

--
{F['agent']}
{F['broker']}
{EMAIL}
{PHONE}
{SITE_LABEL}
{NAME}, {F['place']}
Equal Housing Opportunity
"""

TEMPLATE_BODY = f"""  <!-- BODY SLOT: replace this block. Heading: {FONTS['serif']['family']} 300, 30px, no period at the end.
       Paragraphs: copy the style on the <p> below, inline (Gmail drops classes and <style>).
       Links: gold {GOLD_LIGHT}, underlined. -->
  <h1 style="margin:0 0 22px 0;font-family:{SERIF};font-weight:300;font-size:30px;line-height:36px;color:{INK};">{{{{HEADING}}}}</h1>
  <p style="{P}">{{{{BODY}}}}</p>
  <p style="{P.replace('margin:0 0 18px 0', 'margin:0 0 4px 0')}">{AGENT_FIRST}</p>"""

# Never in the copy: the long dash, an exclamation mark, an unconfirmed fact, or a word listing.json
# email.banned names (on 109: any rental, income or separate-living claim about the cottage).
BANNED = re.compile('|'.join([chr(0x2014), '!', r'Unknown: '] +
                             [r'\b' + re.escape(w) + r'\w*' for w in E.get('banned') or []]), re.I)


def check(text):
    hits = BANNED.findall(text)
    assert not hits, f'banned in copy: {hits}'


def pictures():
    """The email's pictures, cut from the photographer's originals to listing.json email.images sizes."""
    from photo_source import load
    (HERE / 'img').mkdir(exist_ok=True)
    for pic in PICS:
        w, h = pic['size']
        im = ImageOps.fit(load(pic['photo']), (w, h), Image.LANCZOS, centering=tuple(pic.get('center', (0.5, 0.5))))
        im.save(HERE / 'img' / pic['name'], quality=75, optimize=True, progressive=True)


def main():
    pictures()
    page = shell(html.escape(SUBJECT), BODY)
    words_body = re.sub(r'<[^>]+>', ' ', BODY).replace('&rsquo;', "'")
    check(words_body)
    check(TEXT)
    for src in re.findall(r'src="([^"]+)"', page):
        assert src.startswith(IMG + '/') and (HERE / 'img' / src.rsplit('/', 1)[1]).exists(), src
    (HERE / 'launch-email.html').write_text(page)
    (HERE / 'launch-email.txt').write_text(TEXT)
    (HERE / 'subject.txt').write_text(f'Subject: {SUBJECT}\n')
    (HERE / 'letterhead-template.html').write_text(shell('{{SUBJECT}}', TEMPLATE_BODY))
    print('subject', len(SUBJECT), 'chars:', SUBJECT)
    print('body words (heading to sign-off):', len(words_body.split()))
    print('plain-text words, footer included:', len(TEXT.split()))


if __name__ == '__main__':
    main()
