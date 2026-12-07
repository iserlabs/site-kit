#!/usr/bin/env python3
"""Shared parts of the listing site (site-kit listing profile, lifted from the first listing build):
head() with the one connected search record, the 3D tour, the footer and the fact list.
Every fact and line of copy comes from listing.json through tools/listing.py."""
import html
import json

from listing import (AS_OF_ISO, DATA, DESCRIPTION, DOMAIN, F, FACT_ROWS, FOOTER_NOTE, INTRO, INTRO_2, LEGAL,
                     NAME, NUMS, PLACE, PLACE_SHORT, SITE, TAGLINE, TOUR, URL, ALT, AGENT_FIRST)

E = html.escape
AGENT = f"{F['agent']}, {F['broker']}"
SCHEMA = DATA['schema']


def _num(key, field='number'):
    v = NUMS.get(key, {}).get(field)
    return v if isinstance(v, (int, float)) else None


def _ld():
    """One connected search record: listing, home, offer, agent at the brokerage, site. Only facts the page
    shows; a fact still unknown is left out of the record, never guessed."""
    u = URL + '/'
    ref = lambda k: {'@id': u + '#' + k}

    def prop(n, v, **k):
        return {'@type': 'PropertyValue', 'name': n, 'value': v, **k}

    home = {'@type': SCHEMA.get('homeType', 'SingleFamilyResidence'), '@id': u + '#home', 'name': NAME, 'url': u,
            'description': INTRO + ' ' + INTRO_2,
            'address': {'@type': 'PostalAddress', 'streetAddress': NAME, 'addressLocality': F['town'],
                        'addressRegion': F['state'], 'postalCode': F['zip'], 'addressCountry': 'US'}}
    for field, (key, sub) in (('numberOfBedrooms', ('beds', 'number')), ('numberOfBathroomsTotal', ('baths', 'total')),
                              ('numberOfFullBathrooms', ('baths', 'full')), ('numberOfPartialBathrooms', ('baths', 'half')),
                              ('yearBuilt', ('built', 'number'))):
        v = _num(key, sub)
        if v is not None:
            home[field] = v
    fs = SCHEMA.get('floorSize')
    if fs and _num(fs['fact']) is not None:
        home['floorSize'] = {'@type': 'QuantitativeValue', 'value': _num(fs['fact']), 'unitCode': 'FTK', 'unitText': fs['unitText']}
    home['image'] = [f'{URL}/img/{n}-1600.webp' for n in SCHEMA.get('images', [])]
    extra = []
    for p in SCHEMA.get('additional', []):
        if 'numberOf' in p:
            v = _num(p['numberOf'])
            if v is None:
                continue
            extra.append(prop(p['name'], v, **{k: p[k] for k in ('unitCode', 'unitText') if k in p}))
        elif p['fact'] in NUMS and NUMS[p['fact']].get('value') not in (None, ''):
            extra.append(prop(p['name'], F[p['fact']]))
    home['additionalProperty'] = extra
    offer = {'@type': 'Offer', '@id': u + '#offer', 'url': u}
    if _num('price') is not None:
        offer.update({'price': _num('price'), 'priceCurrency': 'USD'})
    offer.update({'businessFunction': 'http://purl.org/goodrelations/v1#' + ('LeaseOut' if DATA['listing'].get('kind') == 'rental' else 'Sell'),
                  'availability': 'https://schema.org/InStock', 'validFrom': AS_OF_ISO, 'itemOffered': ref('home'), 'seller': ref('agent')})
    kind = 'for rent' if DATA['listing'].get('kind') == 'rental' else 'for sale'
    return {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebSite', '@id': u + '#website', 'url': u, 'name': NAME, 'inLanguage': 'en-US'},
        {'@type': 'RealEstateListing', '@id': u + '#listing', 'url': u, 'name': f'{NAME}, {PLACE}, {kind}',
         'description': DESCRIPTION, 'inLanguage': 'en-US', 'dateModified': AS_OF_ISO,
         'isPartOf': ref('website'), 'mainEntity': ref('home'), 'offers': ref('offer'),
         'primaryImageOfPage': {'@type': 'ImageObject', 'url': URL + '/og.jpg', 'width': 1200, 'height': 630}},
        home, offer,
        {'@type': 'Person', '@id': u + '#agent', 'name': F['agent'], 'telephone': '+1-' + F['phone'],
         'email': 'mailto:' + F['email'], 'worksFor': ref('brokerage')},
        {'@type': 'RealEstateAgent', '@id': u + '#brokerage', 'name': F['broker']},
    ]}


def head(fonts, css, theme, title_suffix=''):
    desc = DESCRIPTION
    title = f'{NAME} · {PLACE_SHORT} · {TAGLINE}{title_suffix}'
    og_photo = SITE.get('ogPhoto', 'p01')
    # The page stays closed to search (this tag plus the X-Robots-Tag header) until launch.indexable in
    # listing.json is true; tools/build.sh drops both then.
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{URL}/">
<meta property="og:type" content="website">
<meta property="og:url" content="{URL}/">
<meta property="og:title" content="{E(NAME + ', ' + PLACE)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:image" content="{URL}/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{E(ALT[og_photo])}">
<meta property="og:site_name" content="{E(NAME)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" type="image/png" href="favicon-32.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="theme-color" content="{theme}">
<script type="application/ld+json">{json.dumps(_ld())}</script>
{fonts}
<style>{BASE_CSS}{css}</style>
</head>'''


BASE_CSS = '''
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;overflow-x:clip}body{overflow-x:clip;margin:0;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
img,video{display:block;max-width:100%}img{height:auto}
a{color:inherit}
.film{position:relative;min-height:100vh;min-height:100dvh;overflow:hidden;background:#2a2d30}
.film video,.film .poster{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.film .poster{z-index:0}.film video{z-index:1}
.reveal{opacity:0;transform:translateY(18px);transition:opacity .9s ease,transform .9s ease}
.reveal.in{opacity:1;transform:none}
@media (prefers-reduced-motion: reduce){.reveal{opacity:1;transform:none;transition:none}.film video,.loop video{display:none}}
dialog.lb{border:0;padding:0;background:#0b0b0b;color:#fff;width:100vw;height:100dvh;max-width:none;max-height:none}
dialog.lb::backdrop{background:#0b0b0b}
dialog.lb figure{margin:0;height:100%;display:grid;place-items:center;padding:56px 64px}
dialog.lb img{max-width:100%;max-height:calc(100dvh - 120px);object-fit:contain}
dialog.lb figcaption{position:absolute;left:24px;bottom:18px;font-size:14px;opacity:.85}
dialog.lb button{position:absolute;background:none;border:0;color:#fff;font:inherit;font-size:15px;cursor:pointer;min-width:44px;min-height:44px;padding:10px 14px}
dialog.lb .x{top:10px;right:12px}dialog.lb .prev{left:8px;top:50%;transform:translateY(-50%)}dialog.lb .next{right:8px;top:50%;transform:translateY(-50%)}
@media (max-width:700px){dialog.lb figure{padding:56px 8px}}
.tour{position:relative;width:100%;aspect-ratio:16/9;background:#1c1d1f}
.tour iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.tour .tour-go{position:absolute;inset:0;display:grid;place-items:center;cursor:pointer;border:0;padding:0;background:none;color:inherit}
.tour .tour-go img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
@media (max-width:699px){.tour{aspect-ratio:4/5}}
'''


def tour(img, label_cls='lab'):
    """The 3D walk-through. Loads only on tap (it is heavy and asks for the network), with the listing's own
    floor plan picture as its cover; a plain link opens it full screen in a new tab."""
    cover = DATA['copy'].get('tourCover', 'p03')
    return (f'<div class="tour" data-src="{E(TOUR)}&play=1&qs=1&brand=0">'
            f'<button class="tour-go" type="button" aria-label="Start the 3D walk-through">{img(cover, "100vw")}'
            f'<span class="{label_cls} tour-play">Start the walk-through</span></button></div>'
            f'<p class="tour-alt"><a href="{E(TOUR)}" target="_blank" rel="noopener">Open the 3D tour full screen&nbsp;&rarr;</a></p>')


TOUR_JS = ('''document.querySelectorAll('.tour').forEach(t=>{const b=t.querySelector('.tour-go');if(!b)return;
 b.addEventListener('click',()=>{const f=document.createElement('iframe');f.src=t.dataset.src;f.title='3D walk-through of NAME';
 f.allow='fullscreen; xr-spatial-tracking';f.setAttribute('allowfullscreen','');t.replaceChildren(f)})});''').replace('NAME', NAME)


def footer_lines():
    """The footer: the agent named WITH the brokerage, the listing note, the state's Fair Housing notice
    (NY 19 NYCRR 175.29(c): a licensee's website links it from its homepage), privacy, terms, credit."""
    credit = SITE['credit']
    return (f'<div class="ft-main"><div><p class="ft-who">Listed by {E(F["agent"])}<span>{E(F["broker"])}</span></p>'
            f'<p class="ft-note">{E(FOOTER_NOTE)}</p></div>'
            f'<ul class="ft-links"><li><a href="{E(LEGAL["fairHousingUrl"])}" rel="noopener">{E(LEGAL["fairHousingLabel"])}</a></li>'
            '<li><a href="/privacy">Privacy</a></li><li><a href="/terms">Terms</a></li></ul></div>'
            f'<div class="ft-base"><p>{E(NAME)}, {E(PLACE)}</p><p class="built"><a href="{E(credit["url"])}" rel="noopener">{E(credit["text"])}</a></p></div>')


def facts_dl():
    return '<dl>' + ''.join(f'<div><dt>{E(a)}</dt><dd>{E(b)}</dd></div>' for a, b in FACT_ROWS) + '</dl>'
