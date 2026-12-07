#!/usr/bin/env python3
"""Build src/listing/extras.json from docs/listing-extras-rulings.md (Jake's answers, the record).

The rulings file is the human record; extras.json is what the kit reads. Rerun after each item is
dialed in:  python3 tools/extras_from_rulings.py
Each item section is '### N. <row words> (<date>)' followed by numbered rulings '1) ... 10) ...'.
"""
import json, os, re, sys

H = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(H, '..', 'docs', 'listing-extras-rulings.md')
OUT = os.path.join(H, '..', 'src', 'listing', 'extras.json')

# Which rows the agent sees, and where: package rows carry the packages that include them,
# extras carry their price. Words verbatim from the listings page (jakejjlee content.py, 12/7).
PACKAGE_ROWS = {
    'Three looks to choose from and one round of changes': ('three-looks', ['Essentials', 'Signature', 'Estate']),
    'The site on its own address': ('site', ['Essentials', 'Signature', 'Estate']),
    'The opening film': ('film', ['Essentials', 'Signature', 'Estate']),
    'The showing request form': ('showing-form', ['Essentials', 'Signature', 'Estate']),
    'Search setup': ('search-setup', ['Essentials', 'Signature', 'Estate']),
    'QR codes': ('qr-codes', ['Essentials', 'Signature', 'Estate']),
    'The link preview': ('link-preview', ['Essentials', 'Signature', 'Estate']),
    'Hosting through closing and 30 days after': ('hosting', ['Essentials', 'Signature', 'Estate']),
    'Three Reels': ('reels', ['Signature', 'Estate']),
    'The carousel': ('carousel', ['Signature', 'Estate']),
    'The 8-page brochure and its print-shop file': ('brochure', ['Signature', 'Estate']),
    'The sign rider': ('sign-rider', ['Signature', 'Estate']),
    'The table card': ('table-card', ['Signature', 'Estate']),
    'The agent email': ('agent-email', ['Signature', 'Estate']),
    'A launch checklist': ('launch-checklist', ['Signature', 'Estate']),
    'A wider design board': ('design-board', ['Estate']),
    'An aerial or site plan you can tap through': ('site-plan', ['Estate']),
    'A weekly seller report': ('seller-report', ['Estate']),
    'A longer horizontal film': ('long-film', ['Estate']),
}


def split_rules(body):
    body = ' '.join(body.split())
    parts = re.split(r'(?:^|\s)(\d{1,2})\)\s', body)
    rules = {}
    for i in range(1, len(parts) - 1, 2):
        rules[int(parts[i])] = parts[i + 1].strip()
    return [rules[k] for k in sorted(rules)]


def main():
    md = open(SRC).read()
    shared = re.split(r'^## ', md.split('## The pop-up', 1)[1], maxsplit=1, flags=re.M)[0] if '## The pop-up' in md else ''
    popup = [l[2:].strip() for l in shared.splitlines() if l.startswith('- ')]
    items = []
    for m in re.finditer(r'^### (\d+)\. (.+?) \((\d{1,2}/\d{1,2})\)\n(.*?)(?=^### |\Z)', md, re.S | re.M):
        n, row, date, body = int(m.group(1)), m.group(2).strip(), m.group(3), m.group(4)
        note = re.findall(r'^\((.+)\)\s*$', body, re.M)
        body = re.sub(r'^\(.+\)\s*$', '', body, flags=re.M)
        slug, packages = PACKAGE_ROWS.get(row, (re.sub(r'[^a-z0-9]+', '-', row.lower()).strip('-'), None))
        items.append({
            'n': n, 'id': slug, 'row': row, 'kind': 'package-row' if packages else 'extra',
            'includedIn': packages, 'switch': f'extras.{slug}',
            'fullExample': f'/listings/extras/{slug}/',
            'rules': split_rules(body), 'notes': note,
            'decided': f'Jake 2026-{date.replace("/", "-")}',
        })
    out = {
        '_about': ('Every package row and extra of the listing launch service, with Jake\'s rulings. '
                   'Generated from docs/listing-extras-rulings.md by tools/extras_from_rulings.py; '
                   'edit the rulings file, never this one.'),
        'popup': popup, 'items': items,
    }
    json.dump(out, open(OUT, 'w'), indent=2, ensure_ascii=False)
    open(OUT, 'a').write('\n')
    print(f'{len(items)} items, rules per item: {[len(i["rules"]) for i in items]}, popup rules: {len(popup)}')


if __name__ == '__main__':
    sys.exit(main())
