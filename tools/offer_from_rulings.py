#!/usr/bin/env python3
"""Build src/listing/offer.json from docs/listing-offer-rulings.md (Jake's offer, 2026-12-07, the record).

The rulings file is the human record; offer.json is what the kit reads. Rerun after any change:
    python3 tools/offer_from_rulings.py
Reads the tables under each '## ' section and the verbatim rulings ('### <offering>' then '1) ... 10)').
"""
import json, os, re, sys

H = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(H, '..', 'docs', 'listing-offer-rulings.md')
OUT = os.path.join(H, '..', 'src', 'listing', 'offer.json')

TIERS = ['Bronze', 'Silver', 'Gold']
# Verbatim ruling headings for the core tiers; every other heading is the offering's own name.
CORE_RULES = {'Bronze': 'Core Bronze', 'Silver': 'Core Silver', 'Gold': 'Core Gold'}


def slug(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def sections(md, level):
    mark = '#' * level + ' '
    out, name, buf = {}, None, []
    for line in md.splitlines():
        if line.startswith(mark):
            if name is not None:
                out[name] = '\n'.join(buf)
            name, buf = line[len(mark):].strip(), []
        elif line.startswith('#' * (level - 1) + ' ') and level > 1 and not line.startswith(mark):
            if name is not None:
                out[name] = '\n'.join(buf)
            name, buf = None, []
        elif name is not None:
            buf.append(line)
    if name is not None:
        out[name] = '\n'.join(buf)
    return out


def tables(body):
    """Every markdown table in body, as a list of dicts keyed by its header cells."""
    found, cur, head = [], None, None
    for line in body.splitlines() + ['']:
        if line.startswith('|'):
            cells = [c.strip() for c in line.strip().strip('|').split('|')]
            if head is None:
                head, cur = cells, []
            elif all(re.fullmatch(r':?-+:?', c) for c in cells):
                continue
            else:
                cur.append(dict(zip(head, cells)))
        elif head is not None:
            found.append(cur)
            head, cur = None, None
    return found


def intro(body):
    """The plain lines before the first table: what the offering is for."""
    lines = []
    for line in body.splitlines():
        if line.startswith('|'):
            break
        if line.strip():
            lines.append(line.strip())
    return ' '.join(lines)


def price(text):
    m = re.fullmatch(r'\$([\d,]+)( a month)?', text)
    return int(m.group(1).replace(',', '')) if m else None


def split_rules(body):
    body = ' '.join(body.split())
    parts = re.split(r'(?:^|\s)(\d{1,2})\)\s', body)
    rules = {}
    for i in range(1, len(parts) - 1, 2):
        rules[int(parts[i])] = parts[i + 1].strip()
    return [rules[k] for k in sorted(rules)]


def tier_rows(rows):
    return [{'tier': r['Tier'], 'price': price(r['Price']), 'priceText': r['Price'],
             'includes': r['What is in it'], 'source': r['Source']} for r in rows]


def offering(name, body, kind, rules):
    t = tables(body)
    return {'id': slug(name), 'name': name, 'kind': kind, 'when': intro(body),
            'tiers': tier_rows(t[0]), 'terms': [{'rule': r['Rule'], 'source': r['Source']} for r in t[1]],
            'rules': rules[name], 'decided': 'Jake 2026-12-07'}


def main():
    md = open(SRC).read()
    top = sections(md, 2)
    verbatim = sections(top['Rulings per offering, verbatim'], 3)
    rules = {k: split_rules(v) for k, v in verbatim.items()}

    core_t = tables(top['Core launch tiers'])
    core = []
    for r in core_t[0]:
        core.append({'tier': r['Tier'], 'id': f'core-{slug(r["Tier"])}', 'name': r['Name'],
                     'price': price(r['Price']), 'priceText': r['Price'], 'who': r['Who it is for'],
                     'includes': r['What is in it'], 'ready': r['Ready'], 'source': r['Source'],
                     'rules': rules[CORE_RULES[r['Tier']]], 'decided': 'Jake 2026-12-07'})
    core_terms = [{'tier': r['Tier'], 'rule': r['Rule'], 'source': r['Source']} for r in core_t[1]]

    addons = [offering(n, b, 'addon', rules) for n, b in sections(top['Add-on packages'], 3).items()]
    monthly = [offering(n, b, 'monthly', rules) for n, b in sections(top['Monthly services'], 3).items()]

    bill = tables(top['Billing and terms'])
    out = {
        '_about': ('The listing launch offer (core tiers, add-on packages, monthly services, terms, standing '
                   'rules), Jake 2026-12-07. Generated from docs/listing-offer-rulings.md by '
                   'tools/offer_from_rulings.py; edit the rulings file, never this one. Supersedes the '
                   'Essentials, Signature and Estate packages named in extras.json.'),
        'decided': 'Jake 2026-12-07',
        'core': core, 'coreTerms': core_terms, 'addons': addons, 'monthly': monthly,
        'billing': [{'term': r['Term'], 'rule': r['Rule'], 'source': r['Source']} for r in bill[0]],
        'options': [{'option': r['Option'], 'price': r['Price'], 'source': r['Source']} for r in bill[1]],
        'standing': [{'rule': r['Rule'], 'source': r['Source']} for r in tables(top['Standing rules'])[0]],
    }
    json.dump(out, open(OUT, 'w'), indent=2, ensure_ascii=False)
    open(OUT, 'a').write('\n')
    print(f'core {len(core)}, add-ons {len(addons)}, monthly {len(monthly)}, '
          f'rules per offering: {[len(v) for v in rules.values()]}')


if __name__ == '__main__':
    sys.exit(main())
