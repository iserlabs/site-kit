"""Every fact and every line of copy for this listing, read from listing.json (site-kit listing profile).

listing.json is the one source. Each fact is {"value": ..., "source": "where it was read, and when"}.
A fact nobody has confirmed yet keeps "value": null and renders as a visible labeled unknown
("Unknown: property tax"), never a guess. Copy may name a fact as {key}; it is filled from the facts here,
so a copy line can never drift from the fact it states.

Every builder imports from this module: the page (tools/page.py), the kit (tools/kit.py), the search files,
the legal pages and the deliverables (brochure, print, Reels, carousel, agent email).
"""
import json
import pathlib
import re
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'listing.json').read_text())
DASHES = (chr(8212), chr(8211))


def unknown(key, fact=None):
    label = (fact or {}).get('label') or key.replace('_', ' ')
    return f'Unknown: {label}'


FACTS = {}       # key -> (shown value, source)
NUMS = {}        # key -> the fact's whole record (numbers for structured data live beside the value)
UNKNOWN = []     # keys with no confirmed value
for k, f in DATA['facts'].items():
    if k.startswith('_'):
        continue
    v = f.get('value')
    if v is None or v == '':
        UNKNOWN.append(k)
        v = unknown(k, f)
    FACTS[k] = (str(v), f.get('source') or '')
    NUMS[k] = f
F = {k: v[0] for k, v in FACTS.items()}

SITE = DATA['site']
DOMAIN = SITE['domain']
URL = f'https://{DOMAIN}'
LEGAL = DATA['legal']
COPY = DATA['copy']
DESIGN = DATA['design']
FILM = DATA['film']
KIT = DATA['kit']
LAUNCHED = bool(DATA.get('launch', {}).get('indexable'))

NAME = F['name']
TOWN = F['town']
PLACE = f"{F['town']}, {F['state_name']}"            # Town, New York
PLACE_SHORT = f"{F['town']}, {F['state']}"           # Town, NY
AGENT_FIRST = F['agent'].split()[0]
DIGITS = re.sub(r'\D', '', F['phone'])
TEL = 'tel:+1' + DIGITS if len(DIGITS) == 10 else 'tel:+' + DIGITS
AS_OF, AS_OF_ISO = SITE['asOf']['text'], SITE['asOf']['iso']

# Words a copy line may name as {key}: every fact, plus these few derived from them and the settings.
CTX = dict(F, agent_first=AGENT_FIRST, place=PLACE, place_short=PLACE_SHORT, domain=DOMAIN,
           fair_housing_url=LEGAL['fairHousingUrl'], open_house_form_url=LEGAL.get('openHouseFormUrl') or '')


def fill(x):
    """Fills {key} in a copy string (or every string inside a list or dict) from the facts."""
    if isinstance(x, str):
        def rep(m):
            k = m.group(1)
            if k not in CTX:
                raise KeyError(f'copy names {{{k}}}, which is not a fact in listing.json')
            return CTX[k]
        return re.sub(r'\{([a-z][a-z0-9_]*)\}', rep, x)
    if isinstance(x, list):
        return [fill(v) for v in x]
    if isinstance(x, dict):
        return {k: (v if k in ('photo', 'more', 'id', 'loop') else fill(v)) for k, v in x.items()}
    return x


TAGLINE = fill(COPY['tagline'])
CTX['tagline'] = TAGLINE
SPECS = fill(COPY['specs'])
INTRO = fill(COPY['intro'])
INTRO_2 = fill(COPY['intro2'])
CHAPTERS = [fill(c) for c in COPY['chapters']]
C = {c['id']: c for c in CHAPTERS}
SYSTEMS = fill(COPY.get('systems')) if COPY.get('systems') else None
EFFICIENCY = SYSTEMS['body'] if SYSTEMS else ''
FACT_ROWS = [tuple(fill(r)) for r in COPY['factRows']]
HOMES = fill(COPY.get('homes') or [])
EXPLORE = fill(COPY['explore']) if COPY.get('explore') else None
SHOWING = fill(COPY['showing'])
DESCRIPTION = fill(COPY['description'])
FOOTER_NOTE = fill(COPY['footerNote'])
CTA, CTA_SHORT = COPY.get('cta', 'Request a private showing'), COPY.get('ctaShort', 'Request a showing')
OFFER_LABEL = COPY.get('offerLabel', 'Offered at')
GAL_H = COPY.get('galleryHeading', 'Inside and out')

PHOTOS = DATA['photos']
ALT = {k: v for k, v in PHOTOS['alt'].items() if not k.startswith('_')}
WITHHELD = set(PHOTOS.get('withheld', []))
BIG = {k for k in ALT if k not in set(PHOTOS.get('phoneShots', []))}   # phone shots never fill a wide slot
SHOWN = [n for n in sorted(ALT) if n not in WITHHELD]

MAIL_SUBJECT = fill(COPY.get('mailSubject', '{name}: private showing'))
MAILTO = f"mailto:{F['email']}?subject={urllib.parse.quote(MAIL_SUBJECT, safe='')}"
TOUR = F.get('tour', '')


def colors():
    """The look's named colors from listing.json, plus each one's r,g,b for the CSS tints."""
    c = dict(DESIGN['colors'])
    for k, v in list(c.items()):
        h = v.lstrip('#')
        if len(h) == 6:
            c[k + '_rgb'] = ','.join(str(int(h[i:i + 2], 16)) for i in (0, 2, 4))
    return c


def themed(css):
    """Swaps %%name%% in a template's CSS for the listing's own color or font."""
    vals = dict(colors())
    for role, f in DESIGN['fonts'].items():
        vals[f'{role}_family'] = f['family']
        vals[f'{role}_file'] = f['file']
        vals[f'{role}_weight'] = f['weight']
    out = re.sub(r'%%([A-Za-z_]+)%%', lambda m: vals[m.group(1)], css)
    left = re.findall(r'%%[A-Za-z_]+%%', out)
    if left:
        raise SystemExit(f'themed: unknown look tokens {sorted(set(left))} (add them to listing.json design.colors)')
    return out


def guard(out, where):
    """Refuses a page that carries a long dash or a word left over from the last listing."""
    for bad in DASHES:
        assert bad not in out, (where, 'long dash')
    allowed = DATA.get('guards', {}).get('allowedInside', [])
    text = out
    for a in allowed:
        text = text.replace(a, '')
    for bad in DATA.get('guards', {}).get('banned', []):
        assert bad not in text, (where, bad)
    assert 'fonts.googleapis' not in out and 'fonts.gstatic' not in out, (where, 'Google Fonts')
