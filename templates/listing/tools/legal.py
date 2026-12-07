"""Privacy and terms pages for a listing site (for-sale kit standard, Jake 2026-12-06), plus the 404 page.

Writes site/privacy.html, site/terms.html and site/404.html from listing.json. Plain statements of what
the site actually does: one showing form, no cookies, no analytics, the 3D tour loaded only on tap.
Change a line here only when the site's behavior changes.

Run: python3 tools/legal.py
"""
import html
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from listing import COPY, DATA, DOMAIN, F, LEGAL, NAME, PLACE_SHORT, ROOT, SITE, TEL, guard, themed  # noqa: E402

E = html.escape
AGENT, BROKER, EMAIL, PHONE = F['agent'], F['broker'], F['email'], F['phone']
UPDATED = SITE['legalUpdated']
TOURCO = COPY.get('tourProvider', 'Matterport')
FH, FHL = LEGAL['fairHousingUrl'], LEGAL['fairHousingLabel']
LAWS = LEGAL.get('fairHousingLaws', 'federal, state and local')
RENTAL = DATA['listing'].get('kind') == 'rental'
KIND, DEAL = ('listed for rent', 'lease') if RENTAL else ('listed for sale', 'sell')

CSS = themed('''@font-face{font-family:"%%serif_family%%";src:url(/fonts/%%serif_file%%) format("woff2");font-weight:%%serif_weight%%;font-display:swap}
@font-face{font-family:"%%sans_family%%";src:url(/fonts/%%sans_file%%) format("woff2");font-weight:%%sans_weight%%;font-display:swap}
:root{color-scheme:light}
html,body{margin:0;background:%%stone%%;color:%%ink%%}
body{font:400 17px/1.65 "%%sans_family%%",Arial,sans-serif}
header{background:%%dusk%%;padding:28px max(24px,calc((100vw - 760px)/2))}
header a{font:300 26px/1.2 "%%serif_family%%",Georgia,serif;color:%%paper%%;text-decoration:none;display:inline-flex;min-height:44px;align-items:center}
main{max-width:760px;margin:0 auto;padding:56px 24px 96px}
h1{font:300 clamp(34px,5vw,48px)/1.1 "%%serif_family%%",Georgia,serif;margin:0 0 10px}
.up{color:%%slate%%;margin:0 0 40px;font-size:15px}
h2{font:400 24px/1.25 "%%serif_family%%",Georgia,serif;margin:40px 0 10px}
p,li{max-width:64ch;text-wrap:pretty}ul{padding-left:1.2em}
a{color:%%goldText%%;text-underline-offset:4px}
footer{background:%%dusk%%;color:#c9c4bb;padding:32px max(24px,calc((100vw - 760px)/2)) 48px;font-size:15px}
footer a{color:%%paper%%;display:inline-flex;align-items:center;min-height:44px}''')


def page(title, body, slug):
    return f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{E(title)} · {E(NAME)}</title><meta name="description" content="{E(title)} for {E(NAME)}, {E(F['place'])}.">
<link rel="canonical" href="https://{DOMAIN}/{slug}"><meta name="color-scheme" content="light">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon-32.png" type="image/png">
<style>{CSS}</style></head>
<body><header><a href="/">{E(NAME)}</a></header>
<main><h1>{E(title)}</h1><p class="up">Last updated {UPDATED}</p>
{body}</main>
<footer><p>Listed by {E(AGENT)}, {E(BROKER)}. <a href="mailto:{EMAIL}">{E(EMAIL)}</a> · <a href="{TEL}">{PHONE}</a></p>
<p><a href="/">Back to the house</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="{FH}" rel="noopener">{E(FHL)}</a></p></footer>
</body></html>
'''


PRIVACY = f'''<p>This site exists to show {E(NAME)} and to let you ask {E(AGENT)} for a showing. Here is everything it does with information about you.</p>
<h2>What the showing form collects</h2>
<p>Only what you type: your name and email, and if you choose, your phone number, the days and times that suit you, whether you work with a buyer's agent and their name, and a message. The form also notes the date and time you sent it, and, if you arrived from a printed QR code, which one.</p>
<h2>Who receives it</h2>
<ul><li>{E(AGENT)} of {E(BROKER)} receives your request by email, to reply and arrange a showing.</li>
<li>You receive a copy at the email address you gave.</li>
<li>The emails are delivered by an email service (Resend) acting only to deliver them.</li></ul>
<p>Your information is not sold, rented or shared for marketing, and you are not added to any mailing list.</p>
<h2>What the site does not do</h2>
<p>It sets no cookies, runs no analytics or advertising trackers, and keeps no account for you. The site's host records standard technical logs, such as your IP address and browser type, to keep the site running and secure.</p>
<h2>The 3D tour</h2>
<p>The 3D walk-through is provided by {E(TOURCO)} and loads only when you tap to start it. Once it loads, {E(TOURCO)}'s own privacy policy applies to it.</p>
<h2>Your choices</h2>
<p>To correct or delete what you sent, or to ask any question about it, email <a href="mailto:{EMAIL}">{E(EMAIL)}</a> or call <a href="{TEL}">{PHONE}</a>.</p>'''

TERMS = f'''<p>By using this site you agree to these terms.</p>
<h2>About the information</h2>
<p>This site describes {E(NAME)}, {E(F['place'])}, {KIND} by {E(AGENT)} of {E(BROKER)}. Facts on it come from the listing and are deemed reliable but are not guaranteed. Square footage, lot size, taxes, room counts, systems and dates should be verified independently before you rely on them.</p>
<h2>Not an offer</h2>
<p>Nothing on this site is an offer, a contract or a commitment to {DEAL}. The price, terms and availability can change or be withdrawn at any time without notice. Any {"lease" if RENTAL else "sale"} is governed only by a written contract signed by the parties.</p>
<h2>Photos, films and the 3D tour</h2>
<p>The photos, films and 3D tour show the property for this listing. They may not be copied, republished or used for any other purpose.</p>
<h2>Fair housing</h2>
<p>This property is offered in compliance with {E(LAWS)} fair housing laws. Equal Housing Opportunity. Read the <a href="{FH}" rel="noopener">{E(FHL)}</a>.</p>
<h2>Questions</h2>
<p>Email <a href="mailto:{EMAIL}">{E(EMAIL)}</a> or call <a href="{TEL}">{PHONE}</a>.</p>'''

NOT_FOUND = themed(f'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found · {E(NAME)}</title><meta name="robots" content="noindex">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" href="/favicon-32.png" type="image/png">
<style>
@font-face{{font-family:"%%serif_family%%";src:url(/fonts/%%serif_file%%) format("woff2");font-weight:%%serif_weight%%;font-display:swap}}
@font-face{{font-family:"%%sans_family%%";src:url(/fonts/%%sans_file%%) format("woff2");font-weight:%%sans_weight%%;font-display:swap}}
html,body{{margin:0;min-height:100vh;min-height:100dvh;background:%%dusk%%;color:%%paper%%}}
body{{display:grid;place-items:center;font:400 17px/1.5 "%%sans_family%%",sans-serif;padding:24px;box-sizing:border-box}}
main{{max-width:30rem;text-align:center}}
h1{{font:300 clamp(2.2rem,7vw,3.4rem)/1.1 "%%serif_family%%",serif;margin:0 0 .6em}}
p{{color:%%mute%%;margin:0 0 2em}}
a{{display:inline-flex;align-items:center;min-height:48px;padding:0 1.4em;border:1px solid %%gold%%;color:%%gold%%;text-decoration:none;border-radius:2px}}
a:hover,a:focus-visible{{background:%%gold%%;color:%%dusk%%}}
</style></head>
<body><main><h1>This page isn't here.</h1><p>The listing for {E(NAME)} in {E(PLACE_SHORT)} is one click away.</p><a href="/">See the house</a></main></body></html>
''')

if __name__ == '__main__':
    out_dir = ROOT / 'site'
    out_dir.mkdir(exist_ok=True)
    for slug, title, body in (('privacy', 'Privacy', PRIVACY), ('terms', 'Terms of use', TERMS)):
        out = page(title, body, slug)
        assert chr(33) + ' ' not in out.replace('<!doctype', ''), (slug, 'exclamation')
        guard(out, slug)
        (out_dir / f'{slug}.html').write_text(out)
        print('wrote', slug)
    guard(NOT_FOUND, '404')
    (out_dir / '404.html').write_text(NOT_FOUND)
    print('wrote 404')
