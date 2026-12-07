#!/usr/bin/env python3
"""Hands the resolved facts to the Node side, so the Node scripts never re-read listing.json their own way:
  api/_listing.json            what the showing form's mail route needs (facts, look, the sending approval)
  deliverables/_resolved.json  what the print pieces and the email previews need
Unknown facts arrive already labeled ("Unknown: property tax"), exactly as the page shows them.
  python3 tools/export.py
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from listing import (AGENT_FIRST, ALT, COPY, DATA, DESIGN, DOMAIN, F, NAME, PLACE, ROOT, TAGLINE, TEL, TOWN, UNKNOWN,  # noqa: E402
                     URL, colors, fill)

inq = DATA.get('inquiry', {})
approved = inq.get('sendingApproved') is True
if approved and not inq.get('approvedBy'):
    sys.exit('FAIL export: inquiry.sendingApproved is true but approvedBy is empty (who approved the words, and when)')
email_img = (DATA.get('email', {}).get('images') or [{'name': 'email-dusk.jpg', 'photo': DATA['site'].get('ogPhoto', 'p01')}])[0]

listing = {
    'slug': DATA['listing']['slug'], 'name': NAME, 'place': PLACE, 'town': TOWN,
    'address': f"{NAME}, {F['place']}", 'price': F['price'], 'site': URL, 'siteLabel': DOMAIN,
    'photo': f"{URL}/mail/kit/{email_img['name']}", 'photoAlt': email_img.get('alt') or ALT[email_img['photo']],
    'agent': F['agent'], 'agentFirst': AGENT_FIRST, 'broker': F['broker'], 'email': F['email'], 'phone': F['phone'], 'tel': TEL,
    'from': inq.get('from') or f'showings@{DOMAIN}', 'tourWhat': COPY.get('mailTourWhat', 'the house'),
    'vercelProject': DATA['site'].get('vercelProject', DATA['listing']['slug']), 'vercelTeam': DATA['site'].get('vercelTeam', 'iser-labs'),
    'sendingApproved': approved, 'approvedBy': inq.get('approvedBy') if approved else None,
    'colors': {k: v for k, v in colors().items() if not k.endswith('_rgb')},
    'fonts': {k: v['family'] for k, v in DESIGN['fonts'].items()},
}
(ROOT / 'api').mkdir(exist_ok=True)
(ROOT / 'api/_listing.json').write_text(json.dumps(listing, indent=1, ensure_ascii=False) + '\n')

pr = DATA.get('print', {})
resolved = dict(listing, slug=DATA['listing']['slug'], tagline=TAGLINE, cta=fill(pr.get('cta', 'Walk through the house in 3D')),
                cardPhoto=pr.get('cardPhoto', 'p01'), cardPos=pr.get('cardPos', '50% 60%'),
                mark=DESIGN.get('mark'), fontFiles={k: v['file'] for k, v in DESIGN['fonts'].items()}, unknown=UNKNOWN)
(ROOT / 'deliverables').mkdir(exist_ok=True)
(ROOT / 'deliverables/_resolved.json').write_text(json.dumps(resolved, indent=1, ensure_ascii=False) + '\n')
print('export: api/_listing.json, deliverables/_resolved.json', f'({len(UNKNOWN)} unknown facts: {", ".join(UNKNOWN) or "none"})',
      '| showing emails', 'APPROVED by ' + listing['approvedBy'] if approved else 'OFF until approved')
