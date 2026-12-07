# @iserlabs/site-kit

One engine for every new website. Each site carries one settings file, `sitekit.json`, laid over one of four profiles:

| Profile | For | Starts with |
|---|---|---|
| client | a business | home, services, work, about, inquire |
| str | homes for guests | homes, towns, good to know, book (inquiry until direct booking is bought), house rules per booking site |
| community | a community or a person | about, calendar, teachings, contact |
| tool | an internal page for Jake or the team | one static page from a snapshot, "as of" line, closed to every crawler, a JindoBox job (`templates/tool`, standalone) |

What every site gets from the kit instead of a hand copy: the robots file, the AI-reader file, the deploy-skip script, the repo guard, the dependency-update settings, the full-window hero rule, the inquiry route.

```
site-kit check [dir]                       # settings, managed files, STR facts, pages with no starter page
site-kit files [dir] [--write]             # compare (or write) the managed files in files/
site-kit new <dir> --answers answers.json  # or --profile p --name n --url u
site-kit answers <answers.json> [--out f]  # intake answers -> sitekit.json
site-kit facts <guesty.json> --out <facts.json> [--slugs a,b]
site-kit prove --before <origin> --after <origin> [--routes /a,/b]
site-kit leaks <origin> [--routes /a,/b]   # needs SITE_KIT_SECRETS; fails when none are declared
site-kit tool-check [dir] [--origin <url>]
```

Needs Node 22.18 or later. Everything about a profile (defaults, template layers, intake questions, pages and their routes) is in `src/settings/profiles.json`.

Kit updates reach a live site only when asked for that site.

## Templates and the intake form

- `templates/_shared` holds what all three profiles share; `templates/<profile>` goes over it. `new` copies the profile's layers (the tool profile takes only its own), fills `__SITE_NAME__`, `__SITE_URL__`, `__SITE_SLUG__`, `__KIT_VERSION__`, `__TODAY__`, `__TIME_ZONE__` in every text file, writes `sitekit.json` and the managed files. A page the site lists that has no starter page is named by `new` and `check`.
- The managed files (`files/`: CI, deploy-skip script, repo guard, renovate settings) are written by `new`; `files --write` brings an older site up to the kit's copy, and `keepOwnFiles` in `sitekit.json` lists any it keeps its own version of.
- A new site stays closed to crawlers until `SITE_INDEXABLE=1` is set at launch.
- `pnpm intake` serves the intake form at http://localhost:4173/intake/. "Save my answers" downloads `sitekit-answers.json`, which `new --answers` reads.

## Moving a live site onto the kit (only when Jake asks for that site)

1. Work in a worktree off origin/main. `pnpm add github:iserlabs/site-kit#vX.Y.Z`, add it to `transpilePackages`.
2. `pnpm add` can re-resolve Next's peer set and change built chunk names: keep the lockfile as the original plus only the kit's own lines.
3. Write `sitekit.json` with the site's current crawler list and grouping pinned, so nothing it serves changes. A copied file that differs from the kit goes in `keepOwnFiles`, never overwritten.
4. Build before and after with the same env and run `site-kit prove --before <a> --after <b>`: every route identical.

## Internal tools (profile `tool`)

`site-kit new <dir> --profile tool --name "<name>" --url https://<unguessable>.vercel.app` makes a static tool: `snapshot.mjs` (the data step, yours), `build.mjs` (page from `data/snapshot.json`), `refresh.sh` (snapshot, build, check, push), `job.json` (the JindoBox schedule).

`site-kit tool-check [dir] [--origin <url>]` fails on: no noindex header in `vercel.json`, no robots noindex tag, no phone viewport tag, no "as of" line (`data-as-of`), Google Fonts. Wide fixed sizes and bare tables print as hints only; the phone check that decides is a browser at 390 wide, `phoneFits({ innerWidth, scrollWidth }, width)` from `@iserlabs/site-kit/tool` (the width is `modules.phoneWidth`, 390).
