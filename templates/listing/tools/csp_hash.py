"""Lock the live site's script rule to the scripts it actually ships (2026-12-06).

Reads every page in live/, takes the SHA-256 of each inline <script> that runs JavaScript (JSON-LD data
blocks never run, so they need nothing), and rewrites live/vercel.json so script-src lists those hashes
instead of 'unsafe-inline'. Any other inline script, injected by an attacker, then refuses to run.
Fails loudly when the rule is missing or a page carries an inline event handler a hash cannot cover.
Usage (from tools/live.sh): python3 tools/csp_hash.py
"""
import base64
import hashlib
import json
import pathlib
import re
import sys

LIVE = pathlib.Path(__file__).resolve().parent.parent / 'live'
SCRIPT = re.compile(r'<script(?P<a>[^>]*)>(?P<b>.*?)</script>', re.S | re.I)
HANDLER = re.compile(r'<[^>]+\son[a-z]+\s*=', re.I)

hashes, pages = [], 0
for page in sorted(LIVE.rglob('*.html')):
    s = page.read_text()
    if HANDLER.search(s) or 'javascript:' in s:
        sys.exit(f'FAIL csp: {page.relative_to(LIVE)} has an inline event handler or javascript: link; move it into the script')
    for m in SCRIPT.finditer(s):
        attrs = m.group('a').lower()
        if 'src=' in attrs or 'application/ld+json' in attrs or 'application/json' in attrs:
            continue
        h = "'sha256-" + base64.b64encode(hashlib.sha256(m.group('b').encode('utf-8')).digest()).decode() + "'"
        if h not in hashes:
            hashes.append(h)
        pages += 1

cfg_path = LIVE / 'vercel.json'
cfg = json.loads(cfg_path.read_text())
done = 0
for rule in cfg.get('headers', []):
    for h in rule.get('headers', []):
        if h.get('key') == 'Content-Security-Policy':
            parts = [p.strip() for p in h['value'].split(';')]
            for i, p in enumerate(parts):
                if p.startswith('script-src'):
                    srcs = [x for x in p.split()[1:] if x != "'unsafe-inline'"]
                    parts[i] = ' '.join(['script-src'] + srcs + hashes)
                    done += 1
            h['value'] = '; '.join(parts)
if not done:
    sys.exit('FAIL csp: no script-src in the Content-Security-Policy header of live/vercel.json')
cfg_path.write_text(json.dumps(cfg, indent=2) + '\n')
print(f'csp: script-src locked to {len(hashes)} hash(es) from {pages} inline script(s); unsafe-inline removed')
