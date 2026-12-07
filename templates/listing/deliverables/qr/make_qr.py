"""QR codes for the listing kit, one per printed piece, so a visit can be traced to the piece:
the site address with ?via=brochure / sign / table. segno, error correction M, the site's dusk color,
4-module quiet zone; SVG at 10 px a module, PNG at 40 px a module.
Run: python3 -I deliverables/qr/make_qr.py"""
import pathlib
import sys

import segno

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / 'tools'))
from listing import URL, colors  # noqa: E402

SITE = URL.rstrip('/') + '/'
DARK = colors()['dusk']
for key, via in (('b', 'brochure'), ('s', 'sign'), ('t', 'table')):
    url = f'{SITE}?via={via}'
    q = segno.make(url, error='m', boost_error=False)
    q.save(HERE / f'qr-{key}.svg', scale=10, border=4, dark=DARK, xmldecl=True)
    q.save(HERE / f'qr-{key}.png', scale=40, border=4, dark=DARK, light='#ffffff')
    print(f'qr-{key}', url, 'version', q.version, q.error, q.symbol_size(scale=1, border=4))
