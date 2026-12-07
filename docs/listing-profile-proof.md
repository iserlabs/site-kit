# Listing profile proof: 109 W Park Ave rebuilt by the kit

Bottom line: the kit rebuilds 109 W Park Ave's home page and private launch kit page **byte for byte**. Every PDF in the kit has the same name, page count, page size and rendered pixels. What still differs is listed below with its reason; none of it is a word, figure or layout on the page or the kit page.

Run on 2026-12-06, kit 0.4.0, branch feat/listing-profile.

## How it was run

| Step | What happened |
|---|---|
| Facts | `listing-109.json` written from 109's own sources by a generator that imports a read-only scratch copy of 109's `tools/content.py` (kept beside the plan in `_reports/create-site-kit-2026-12-06/listing-proof/`, not in this repo). 32 facts, each with its source; 1 unknown (photographer name, never named in the 109 repo). |
| Scaffold | `site-kit new site --answers answers.json` into a temp folder, then `listing.json` replaced by `listing-109.json`. |
| Photos | The temp folder links to 109's `source/orig`, `source/straight` and `film/` read only; nothing was written into the 109 repo. |
| Build | `tools/build.sh site`, `film`, `print`, `reels`, `kit`, `live` (Python 3.12 with requirements.txt, Node 24, ffmpeg, pdftoppm). |
| Compare | Every file in the built `live/` against `~/Claude/109-w-park-ave/live` by SHA-256; text diffs for pages; `pdfinfo` page counts; PDFs rendered and compared pixel by pixel; video by frame count and PSNR. |
| Checks | `site-kit check` and `site-kit listing-check` on the built folder: all ok. Two notes: photo license not confirmed in writing, photographer unknown. |

## Result

| What | 109 live | Kit build | Same? |
|---|---|---|---|
| index.html | 1 | 1 | byte-identical |
| Kit page (kit/d284f1bf833a/index.html) | 1 | 1 | byte-identical |
| privacy.html, terms.html, 404.html, robots.txt, sitemap.xml, llms.txt, vercel.json | 7 | 7 | byte-identical (after the fixes below) |
| Kit file set (names) | 25 | 25 | same names |
| Brochure PDF | 8 pages, 792 x 612 pt | 8 pages, 792 x 612 pt | pixel-identical render |
| Brochure print shop PDF | 8 pages, 810 x 630 pt | 8 pages, 810 x 630 pt | pixel-identical render |
| Sign rider PDF | 1 page, 1800 x 504 pt | 1 page, 1800 x 504 pt | pixel-identical render |
| Table card PDF | 1 page, 432 x 576 pt | 1 page, 432 x 576 pt | pixel-identical render |
| Reels | 3 (612, 522, 612 frames) | 3 (612, 522, 612 frames) | 2 byte-identical, 1 within encoder noise |
| Whole live/ folder | 341 files | 308 files | 280 byte-identical, 26 differ in bytes, 37 on one side only |

## Differences that remain, and why

| # | Files | Difference | Why it stays |
|---|---|---|---|
| 1 | api/inquire.js, api/_mail.js | The kit's route reads the listing from `api/_listing.json` and carries the sending gate: nothing sends until `inquiry.sendingApproved`, `approvedBy` and `INQUIRY_SENDING=on` all hold. | Intended: the kit's route is generic and gated. 109's live route has no gate. |
| 2 | api/_listing.json, api/package.json (kit only) | The route's settings, and a marker that the api folder is CommonJS. | Intended, same reason as 1. |
| 3 | fonts/d4-general-sans-400/500.woff2 (109 only) | Two font files 109 ships but its page never loads. | Intended: the kit ships only the fonts the page uses. |
| 4 | 33 img/ files (109 only) | Web sizes of the 13 withheld photos (p00, p23, p24, p50, p72, p77, p78, p80 to p85). | Intended: the kit never publishes a withheld photo (p00 carries another company's name). The page never used them. |
| 5 | 12 film/ch-* loops | Same names, same 7.46 s length, same shots, cut from 109's own Omni clips by the kit's `tools/film.py`; bytes differ, picture within 33 to 38 dB PSNR. | Re-encoded, not copied. A closer match would mean copying 109's files, which proves nothing. |
| 6 | Opening film (film/hero-*) | Copied from 109, so identical. | Not closable: 109 cut it from Omni raw takes kept outside its listing data; a new listing lists its shots in `film.hero` (clips or stills) and `tools/film.py` cuts them. |
| 7 | reel-the-cottage.mp4 | Same 612 frames; from frame 98 on, the picture differs by about 58 dB PSNR (invisible); the end card is identical. | Encoder-level noise. The other two Reels are byte-identical, so the shot list and text match. |
| 8 | 4 kit PDFs | 2 bytes apart; every page renders pixel-identical. | File metadata, not content. |
| 9 | mail/kit/email-dusk.jpg, email-both-homes.jpg, kit email-preview.jpg | Same photos, same 1200 x 800 and 1100 x 733 sizes, same JPEG quality; bytes differ. | 109 made these two by hand with no script; the kit cuts them from the photographer's originals, so they can be rebuilt. |
| 10 | mail/kit/alert-600.png, receipt-600.png, form-filled.png | Same sizes (form 1600 x 932); the sample request's message is neutral. | Intended: 109's sample mentioned its cottage; the kit's sample fits any listing. |
| 11 | kit zip | Differs. | It holds items 7 and 9. |

## Fixed during the proof

| Found | Fix |
|---|---|
| privacy and terms links lost their gold color: a look token with a capital letter (`goldText`) was never filled; the brochure carried the same gap. | Tokens match any letter case, and a token left unfilled now stops the build. |
| The showing-email preview crashed: the site folder is an ES module package and the route is CommonJS. | `api/package.json` marks the api folder CommonJS; the build copies it to live. |
| vercel.json forwarded the wrong old project address. | The project name in `listing-109.json` now comes from 109's own Vercel link file. |
| Email pictures were heavier than 109's. | Saved at 109's JPEG quality. |
| The form picture was a different size and opened without the site's fonts. | It shoots the form's own section at 109's size, and the working copy now carries its fonts. |
| A price date like "December 6, 2026" landed on December 5 on a machine west of UTC. | Read as written, whatever the time zone; tested in three zones. |
