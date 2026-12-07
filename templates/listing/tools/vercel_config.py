#!/usr/bin/env python3
"""Writes vercel.json (the hosting rules) from listing.json: security headers on every page, long caching
for pictures and film, the private kit kept out of search, www and the old project address forwarded to the
domain, and, until launch.indexable is true, a site-wide noindex header so nothing reaches Google early.
tools/build.sh copies it into live/, where tools/csp_hash.py then locks the script rule to the page's own script.
  python3 tools/vercel_config.py"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from listing import DOMAIN, LAUNCHED, ROOT, SITE  # noqa: E402

FRAME = SITE.get('tourFrame', 'https://my.matterport.com')
CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
       "media-src 'self'; font-src 'self'; connect-src 'self'; "
       f"frame-src {FRAME}; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'; "
       "upgrade-insecure-requests")
NOINDEX = {'key': 'X-Robots-Tag', 'value': 'noindex, nofollow'}
cache = [{'key': 'Cache-Control', 'value': 'public, max-age=31536000, immutable'}]
every = [
    {'key': 'Content-Security-Policy', 'value': CSP},
    {'key': 'X-Content-Type-Options', 'value': 'nosniff'},
    {'key': 'Referrer-Policy', 'value': 'strict-origin-when-cross-origin'},
    {'key': 'X-Frame-Options', 'value': 'DENY'},
    {'key': 'Permissions-Policy', 'value': 'camera=(), microphone=(), geolocation=()'},
    {'key': 'Strict-Transport-Security', 'value': 'max-age=63072000; includeSubDomains'},
]
if not LAUNCHED:
    every.append(NOINDEX)   # search stays off until launch.indexable is true in listing.json
hosts = [f'www.{DOMAIN}'] + ([f"{SITE['vercelProject']}.vercel.app"] if SITE.get('vercelProject') else [])
cfg = {
    'cleanUrls': True,
    'trailingSlash': False,
    'headers': [
        {'source': '/kit/(.*)', 'headers': [NOINDEX]},
        {'source': '/film/(.*)', 'headers': cache},
        {'source': '/img/(.*)', 'headers': cache},
        {'source': '/(.*)', 'headers': every},
    ],
    'redirects': [{'source': '/:path*', 'has': [{'type': 'host', 'value': h}],
                   'destination': f'https://{DOMAIN}/:path*', 'permanent': True} for h in hosts],
}
(ROOT / 'vercel.json').write_text(json.dumps(cfg, indent=2) + '\n')
print('vercel.json:', 'open to search' if LAUNCHED else 'noindex until launch', '| redirects', ', '.join(hosts))
