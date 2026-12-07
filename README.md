# @iserlabs/site-kit

One engine for every new website. Each site carries one settings file, `sitekit.json`, laid over one of five profiles:

| Profile | For | Starts with |
|---|---|---|
| client | a business | home, services, work, about, inquire |
| str | homes for guests | homes, towns, good to know, book (inquiry until direct booking is bought), house rules per booking site |
| community | a community or a person | about, calendar, teachings, contact |
| tool | an internal page for Jake or the team | one static page from a snapshot, "as of" line, closed to every crawler, a JindoBox job (`templates/tool`, standalone) |
| listing | one home for sale (or a rental at $10,000 a month and up) | one page with film, tour and showing form, plus the agent's launch kit: brochure, sign rider, table card, QR codes, Reels, carousel, agent email (`templates/listing`, standalone) |

What every site gets from the kit instead of a hand copy: the robots file, the AI-reader file, the deploy-skip script, the repo guard, the dependency-update settings, the full-window hero rule, the inquiry route.

```
node bin/site-kit.mjs check <site>        # settings, copied files, STR facts
node bin/site-kit.mjs new <dir> --answers answers.json
node bin/site-kit.mjs prove --before <origin> --after <origin>
node bin/site-kit.mjs listing-check <site>  # a listing: facts sourced, Fair Housing link, noindex until launch
```

Kit updates reach a live site only when asked for that site.

## Templates and the intake form

- `templates/_shared` holds what the website profiles (client, str, community) share; `templates/<profile>` goes over it. `new` copies both, fills `__SITE_NAME__`, `__SITE_URL__`, `__SITE_SLUG__`, `__KIT_VERSION__`, `__TODAY__`, writes `sitekit.json` and the managed files.
- A new site stays closed to crawlers until `SITE_INDEXABLE=1` is set at launch.
- `pnpm intake` serves the intake form at http://localhost:4173/intake/. "Save my answers" downloads `sitekit-answers.json`, which `new --answers` reads.

## Moving a live site onto the kit (only when Jake asks for that site)

1. Work in a worktree off origin/main. `pnpm add github:iserlabs/site-kit#vX.Y.Z`, add it to `transpilePackages`.
2. `pnpm add` can re-resolve Next's peer set and change built chunk names: keep the lockfile as the original plus only the kit's own lines.
3. Write `sitekit.json` with the site's current crawler list and grouping pinned, so nothing it serves changes. A copied file that differs from the kit goes in `keepOwnFiles`, never overwritten.
4. Build before and after with the same env and run `site-kit prove --before <a> --after <b>`: every route identical.

## Internal tools (profile `tool`)

`site-kit new <dir> --profile tool --name "<name>" --url https://<unguessable>.vercel.app` makes a static tool: `snapshot.mjs` (the data step, yours), `build.mjs` (page from `data/snapshot.json`), `refresh.sh` (snapshot, build, check, push), `job.json` (the JindoBox schedule).

`site-kit tool-check [dir] [--origin <url>]` fails on: no noindex header in `vercel.json`, no robots noindex tag, no phone viewport tag, no "as of" line (`data-as-of`), Google Fonts. Wide fixed sizes and bare tables print as hints only; the phone check that decides is a browser at 390 wide, `phoneFits({ innerWidth, scrollWidth })` from `@iserlabs/site-kit/tool`.

## A home for sale (profile `listing`)

One file, `listing.json`, holds every fact, line of copy, photo pick and setting for the site and the launch kit. Every fact is `{ "value", "source" }`: where it was read, and when. A fact nobody has confirmed keeps `value: null` and shows everywhere as "Unknown: property tax", never a guess. Copy names facts as `{price}`, so a line can never drift from the fact it states. Lifted from 109 W Park Ave as shipped; the proof is `docs/listing-profile-proof.md`.

`site-kit new <dir> --answers answers.json` (intake profile "A home for sale") writes `listing.json` with each answered fact sourced to the intake, the rest unknown. The site is static HTML built by Python and Node scripts (`tools/`, `deliverables/`); it needs `pip install -r requirements.txt`, `pnpm install`, ffmpeg and pdftoppm.

`site-kit listing-check [dir]` fails on: a fact with no source (or a value whose source still says unknown), no Fair Housing notice link, the brokerage not named next to the agent, Google Fonts, a missing security header, search open before `launch.indexable` (or noindex left on after), a form that posts anywhere but `/api/inquire`, the sending gate missing from `api/inquire.js`, sending or launch switched on without `approvedBy`. It notes an unconfirmed photo license and every unknown fact.

The showing form sends nothing until three things hold: `inquiry.sendingApproved` true, `inquiry.approvedBy` naming who approved the emails and when, and `INQUIRY_SENDING=on` on the host. Until then a request is logged and the visitor sees "The form is not switched on yet."

### The 72-hour run

| Hours | Step | What happens | Command |
|---|---|---|---|
| 0 to 4 | Facts and photos in | Intake answers in; `new` writes `listing.json`. The photographer's files go in `source/orig/` and are listed in `source/photos.json`. Every other fact is read from the listing page with its source. | `site-kit new <dir> --answers answers.json` |
| 4 to 10 | Photo pick board | Every photo at web size; pick the order, the chapter photos, the withheld ones (`photos.withheld`) and the alt text. | `pnpm build:site` |
| 10 to 24 | Film | The opening film and chapter loops from the photographer's stills or approved clips (`film.hero`, `film.loops`); never AI video from a still. | `pnpm build:film` |
| 24 to 36 | Three looks | Three directions on the real page (colors, type, chapter order in `design`) on one board; Jake picks one. | edit `design`, `pnpm build:site` |
| 36 to 44 | One revision | One round of changes on the picked look, from the agent and Jake together. | `pnpm build:site` |
| 44 to 60 | Kit render | Brochure (emailed and print shop PDFs), sign rider, table card, QR codes, carousel, Reels, agent email, form pictures, then the private kit page. | `pnpm build:print`, `pnpm build:reels`, `pnpm build:kit` |
| 60 to 66 | Checks | Facts approved by the agent; `listing-check`; the phone and print checks on the real files. | `pnpm build:live`, `site-kit listing-check .` |
| 66 to 72 | Launch | Jake's GO: deploy `live/`, then set `launch.indexable` and `inquiry.sendingApproved` with who approved each, rebuild, redeploy, verify on the live address. | `pnpm build:live` |
