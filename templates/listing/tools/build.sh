#!/bin/sh
# Build the listing site and its launch kit from listing.json (site-kit listing profile).
#   sh tools/build.sh [stage]      stage: all (default) | site | film | print | reels | kit | live
#   site   photos to web sizes, icons, the page, legal pages, hosting rules
#   film   the opening film and chapter loops from listing.json film (slow; run when film/ changes)
#   print  QR codes, brochure (emailed + print shop PDFs), sign rider, table card, carousel, agent email,
#          showing-form email previews, form picture
#   reels  the Reels (slow)
#   kit    the agent's private launch kit page at site/kit/<slug>/
#   live   assembles live/, the folder that deploys: noindex stays until launch.indexable is true
# Nothing here sends an email or deploys. Python: PYTHON (default python3), with requirements.txt installed.
set -e
cd "$(dirname "$0")/.."
PY=${PYTHON:-python3}
STAGE=${1:-all}
run() { echo "== $*"; "$@"; }
has() { [ "$STAGE" = all ] || [ "$STAGE" = "$1" ]; }

run $PY -I tools/export.py

if has site; then
  if [ -f source/photos.json ]; then run $PY -I tools/imgs.py; else echo 'site: no source/photos.json yet (put the photographer files in source/orig, list them in source/photos.json)'; exit 1; fi
  run $PY -I tools/icons.py
  mkdir -p site/fonts && cp fonts/*.woff2 site/fonts/   # the working copy opens with its own fonts
  run $PY -I tools/page.py
  run $PY -I tools/legal.py
  run $PY -I tools/vercel_config.py
fi

if [ "$STAGE" = film ]; then
  run $PY -I tools/film.py
fi

if has print; then
  D=deliverables
  NAME=$($PY -I -c "import json;print(json.load(open('deliverables/_resolved.json'))['name'])")
  SLUG=$($PY -I -c "import json;print(json.load(open('listing.json'))['listing']['slug'])")
  run $PY -I $D/qr/make_qr.py
  run $PY -I $D/brochure/make_fonts.py
  run $PY -I $D/brochure/prep_photos.py
  PHOTO_DIR=photos-email LONG=2400 Q=84 run $PY -I $D/brochure/prep_photos.py
  # the emailed PDF (no bleed) and the print shop file (0.125 in bleed, trim marked)
  BLEED_IN=0 PHOTO_DIR=photos-email OUT_HTML=brochure.html run $PY -I $D/brochure/build.py
  BLEED_IN=0.125 PHOTO_DIR=photos OUT_HTML=brochure-print.html run $PY -I $D/brochure/build.py
  (cd $D/brochure && run node render.mjs brochure.html "$NAME Brochure (11 x 8.5 in).pdf" placement.json)
  (cd $D/brochure && run node render.mjs brochure-print.html "$NAME Brochure, print shop file with 0.125 in bleed (11.25 x 8.75 in).pdf" placement-print.json)
  (cd $D/brochure && run node set_trim.mjs "$NAME Brochure, print shop file with 0.125 in bleed (11.25 x 8.75 in).pdf")
  rm -f $D/brochure/page-*.png
  run pdftoppm -r 150 -png "$D/brochure/$NAME Brochure (11 x 8.5 in).pdf" $D/brochure/page
  for f in $D/brochure/page-0*.png; do [ -e "$f" ] && mv "$f" "$(echo "$f" | sed 's/page-0/page-/')"; done
  run node $D/print/build_print.mjs
  run node $D/print/set_boxes.mjs $D/print/$SLUG-sign-rider-24x6.pdf $D/print/$SLUG-table-card-5x7.pdf
  mkdir -p $D/print/previews
  run pdftoppm -r 200 -x 100 -y 100 -W 4800 -H 1200 -png -singlefile $D/print/$SLUG-sign-rider-24x6.pdf $D/print/previews/$SLUG-sign-rider-24x6-trim
  run pdftoppm -r 100 -png -singlefile $D/print/$SLUG-sign-rider-24x6.pdf $D/print/previews/$SLUG-sign-rider-24x6-full
  run pdftoppm -r 200 -x 100 -y 100 -W 1000 -H 1400 -png -singlefile $D/print/$SLUG-table-card-5x7.pdf $D/print/previews/$SLUG-table-card-5x7-trim
  run pdftoppm -r 100 -png -singlefile $D/print/$SLUG-table-card-5x7.pdf $D/print/previews/$SLUG-table-card-5x7-full
  run $PY -I $D/social/carousel/make_carousel.py
  run $PY -I $D/letterhead/build.py
  run node $D/letterhead/shot.mjs
  run node tools/inquiry_preview.mjs
  run node tools/form_shot.mjs
fi

if has reels; then
  run $PY -I deliverables/social/build_reels.py all
fi

if has kit; then
  run $PY -I tools/kit.py
fi

if has live; then
  mkdir -p live && find live -mindepth 1 -maxdepth 1 ! -name .vercel -exec rm -rf {} + && mkdir -p live/fonts live/api live/mail/kit
  cp site/index.html live/index.html
  cp -R site/img live/
  [ -d site/film ] && cp -R site/film live/
  cp fonts/*.woff2 live/fonts/
  cp site/favicon.ico site/favicon-32.png site/apple-touch-icon.png site/icon-512.png site/og.jpg live/
  cp vercel.json live/vercel.json
  cp site/404.html site/privacy.html site/terms.html live/
  cp api/*.js api/_listing.json api/package.json live/api/
  for f in deliverables/inquiry/previews/alert-600.png deliverables/inquiry/previews/receipt-600.png deliverables/inquiry/form/form-filled.png; do
    [ -f "$f" ] && cp "$f" live/mail/kit/
  done
  [ -d deliverables/letterhead/img ] && cp deliverables/letterhead/img/*.jpg live/mail/kit/ 2>/dev/null || true
  run $PY -I tools/seo.py
  [ -d site/kit ] && cp -R site/kit live/
  LAUNCHED=$($PY -I -c "import json;print(bool(json.load(open('listing.json')).get('launch',{}).get('indexable')))")
  if [ "$LAUNCHED" = True ]; then
    # open to search: the page drops the noindex tag the working copy keeps
    sed -i.bak 's#<meta name="robots" content="noindex, nofollow">##' live/index.html && rm -f live/index.html.bak
    ! grep -q 'name="robots"' live/index.html || { echo 'noindex still in live/index.html'; exit 1; }
  else
    grep -q 'name="robots" content="noindex' live/index.html || { echo 'FAIL: not launched, but live/index.html has no noindex'; exit 1; }
    echo 'live: noindex kept (launch.indexable is false in listing.json)'
  fi
  run $PY -I tools/csp_hash.py
  # every local file the page asks for must exist
  $PY -I - <<'PY'
import pathlib
import re
s = pathlib.Path('live/index.html').read_text()
refs = set(re.findall(r'''(?:src|href|srcset|data-loop|poster)=["']([^"'#]+)''', s)) | set(re.findall(r'url\(([^)]+)\)', s))
miss = []
for r in refs:
    for part in r.split(','):
        u = part.strip().split(' ')[0]
        if not u or u.startswith(('http', 'mailto', 'tel', 'data:', '/')):
            continue
        cands = [u] if '.' in u.split('/')[-1] else [u + '.mp4', u + '-phone.mp4']
        for c in cands:
            if not pathlib.Path('live', c).exists():
                miss.append(c)
print('missing:', miss or 'none')
raise SystemExit(1 if miss else 0)
PY
fi
echo "build: $STAGE done"
