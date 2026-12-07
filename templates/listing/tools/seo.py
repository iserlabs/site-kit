#!/usr/bin/env python3
"""Search files for the listing site, written into live/ after tools/build.sh copies the page:
robots.txt, sitemap.xml (the one page) and llms.txt (the listing facts in plain text for AI assistants).
Until launch.indexable in listing.json is true, robots.txt closes the whole site.
Every fact comes from listing.json through tools/listing.py.
  python3 tools/seo.py
"""
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from listing import DATA, AS_OF, AS_OF_ISO, F, FACT_ROWS, INTRO, INTRO_2, LAUNCHED, NAME, PLACE, ROOT, URL  # noqa: E402

LIVE = ROOT / 'live'
if LAUNCHED:
    robots = (f'# {NAME}. Search engines and AI assistants may read and cite this listing.\n'
              'User-agent: *\nAllow: /\nDisallow: /kit/\n\n'
              f'Sitemap: {URL}/sitemap.xml\n')
else:
    robots = f'# {NAME}. Closed to every crawler until launch (listing.json launch.indexable).\nUser-agent: *\nDisallow: /\n'
sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
           f'<url><loc>{URL}/</loc><lastmod>{AS_OF_ISO}</lastmod></url>\n</urlset>\n')
price_label = FACT_ROWS[0][0] if FACT_ROWS else 'Price'
kind = 'for rent' if DATA['listing'].get('kind') == 'rental' else 'for sale'
rows = '\n'.join(f'- {a}: {b}' + (f' (as of {AS_OF}, {kind})' if a == price_label else '') for a, b in FACT_ROWS)
llms = (f'# {NAME}, {PLACE}\n\n> {INTRO} {INTRO_2}\n\n## Facts from the listing\n{rows}\n'
        f'- Listed by: {F["agent"]}, {F["broker"]} ({F["phone"]}, {F["email"]})\n')
for name, text in (('robots.txt', robots), ('sitemap.xml', sitemap), ('llms.txt', llms)):
    (LIVE / name).write_text(text)
print('seo: wrote robots.txt, sitemap.xml, llms.txt in live/', '(open to search)' if LAUNCHED else '(closed until launch)')
