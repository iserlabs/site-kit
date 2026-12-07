# site-kit untangle: decision log (2026-12-06)

Branch `untangle/2026-11` from origin/main 1f9303b. Full problem list with file:line: `docs/untangle-problems.md`.
House rules: behavior stays the same (bugs excepted), comments that restate code go, every test is kept
(a test moves or changes only when the code it covers moves), no AI traces in commits.
Behavior proof: `../snapshot.sh before|after site` (tests, typecheck, `new` for all 4 profiles hashed file by file,
`check`, `files`, `tool-check`), plus lint.

Public pieces the live sites use, kept stable: package root `.`, `./robots`, `./settings`, `seo.crawlers` (list),
`seo.crawlerGrouping` (`each`/`together`), `seo.host`, `keepOwnFiles`, `defineSite`, `buildRobots`.

## Fixes, each above the problems it solves

- **F1 (done). The kit knows its own files by its own root, never by a folder name.** `bin/hooks.mjs` compares URLs with the
  kit root taken from `import.meta.url`; the TypeScript stripping and JSON attribute apply only there. The
  experimental-type-stripping warning is silenced once, in the hook. `engines.node` becomes `>=22.18.0` everywhere
  the kit states a minimum (kit package.json, both template package.json files); `.nvmrc` and CI keep 24 (the version
  to run, not the minimum). The CLI imports the TypeScript modules lazily, only in the commands that need them.
  - hooks.mjs:8,26 folder-name gate (crash in any folder not named site-kit; also matches unrelated `/site-kit/` paths)
  - Node version in five places with three answers; `engines >=20` is wrong for `stripTypeScriptTypes`
  - CLI eagerly imports settings/str/tool for every command
- **F2 (done). profiles.json is the one list of profiles and everything about them.** Each profile entry carries its
  defaults, its template layers (e.g. `["_shared","client"]`, tool = `["tool"]`), its intake set (variants, or
  `null` for tool: no client intake), its page registry (F5), its timeZone where relevant. The TS `Profile` type and
  `PROFILES` derive from the JSON keys; `src/intake/profiles.mjs` reads the same JSON (the browser form fetches it the
  way it fetches the question files). One function builds a new site's sitekit.json from (profile, answers), used by
  both `new` and `answers` (no second writer). A test makes a tool site with `new` and runs `tool-check` after
  building it.
  - profile list repeated in ~12 places; `tool` half-registered (no intake set, no test)
  - two writers of sitekit.json with different defaults (`writeSettings` vs `answers`)
  - CLI/answers branches `profile === "tool"|"str"`, skip `_shared` for tool, facts default for str
  - intake engine hard-codes `'client'` as the only profile with variants; one-entry variant lists
- **F3 (done). Settings rules are a table of data, not if-chains.** `checkSettings` runs a list of rules, each with the
  profiles it applies to and its plain-words message. The banned phone list holds SHA-256 digests of the digits
  (country code stripped), never the number; the check hashes the candidate the same way. No real number appears in
  code or tests (tests use a made-up number and its digest).
  - `SITE_PHONE_BANS` writes a personal phone number into a public MIT package and its test
  - profile-specific rules hard-wired into the shared validator; one-off string checks
- **F4 (done). A setting either changes what a site does, or it goes.**
  Wire (default = today's hard-coded value, so output is unchanged): `inquiry.enabled` (template route answers 404
  when off), `inquiry.askCostAndPayoff` (template form and handler fields read it), tool `modules.phoneWidth` and
  the house `timeZone` (src/tool and the CLI's dates read the settings; one default in profiles.json `shared`),
  `facts.file` (one default in the str profile; CLI check and template import agree), STR `modules.areaPages`,
  `guidebookLinks`, `houseRulesPerChannel` (template hides the piece when off), `board` (kept: /create reads it).
  Remove (nothing implements them): `hero.*`, `fonts.selfHosted`, `kitUpdates`, `phone.placement`, `upgrades` +
  `upgraded()`, `modules.desk|payments|gate|events|mailingList`, `modules.snapshot.runsOn|asOf`,
  `facts.source|refresh`, `brand` (if unread). The rulings they recorded stay in CLAUDE.md / hero.css comments.
  Declare in `SiteSettings` every key templates read (`summary`, `story`, `teacher`, `homes`, `areas`, `petsNote`,
  `intake`, `keepOwnFiles`), so no template casts `as unknown as`; the core type no longer carries STR fields
  (`pets`, booking, guestEmails live in an STR section type the str module owns).
  - settings set but unread (hero, fonts, askCostAndPayoff, enabled, board, phoneWidth, snapshot.*, modules.*, facts.*)
  - templates reach into settings via `as unknown as` casts; `[extra]` hole; str module casts back out
  - `upgraded()`/`upgrades`, `kitUpdates`, `phone.placement`: extension points / single-value settings
- **F5 (done). One page registry per profile.** profiles.json maps each page slug to its intake label and its route; the
  intake options, the answers slugifier and each template's routes read it. A page asked for with no starter route
  is named by `new` and `check` ("no starter page for Menu: build it on the board") instead of skipped silently.
  `/book?home=` keeps its `home` parameter and the book page reads it (names the home); the unread `listing`
  parameter goes.
  - four page lists that must agree and don't; `pages.ts` silently skips unknown pages
  - `_shared/pages.ts` imports a `./routes` only profile folders supply (state the contract in one place)
  - route paths repeated by hand; `/book?home&listing` link with no receiver
- **F6 (done). Managed files have one home: `files/`.** `MANAGED` is derived from what is in `files/` (with its target
  path), `new` writes them from there, the duplicate template ci.yml goes, vercel-ignore's header says the kit holds
  the copy for kit sites. The tool template's vercel.json is the one copy; the tool check validates rules against
  it (no TOOL_VERCEL constant twin, no third `"public"` default). The intake page loads the fonts from the template
  folder (one copy in the kit). Placeholder tokens and the text-file extension list are one exported table used by
  the filler and the "no placeholder left" test. One slug function (bin/lib) for the CLI. Prove-mask regexes move to
  their own module.
  - files/ci.yml vs template ci.yml; MANAGED lists 3 of 4; two canonical homes for vercel-ignore
  - templates/tool/vercel.json vs TOOL_VERCEL vs CLI default
  - intake/fonts duplicate; placeholder tokens and file-type list differ between filler and test; 4 slug functions
  - lib.mjs mixes managed files and per-site prove masks
- **F7 (done). One launch switch and one set of STR rules.** `isIndexable(site, env)` lives in the kit and both robots and
  the template's `indexable()` call it. STR channels are one table (channel -> label, pets allowed) owned by
  `src/str`, used by the settings rules, the str module and the template's booking-site list. One `looksLikeCode`
  used by the facts check, the guidebook check and the tool job check.
  - indexable switch implemented twice; Booking.com-no-pets in four places; OTA/price rules repeated
  - code-detection regexes written four times
- **F8 (done). CLI arguments parsed once, with declared flags.** Boolean flags are known, so `files --write ./site` uses
  `./site`; a flag missing its value and `new --profile tool` without `--url` give a plain message.
  - `positional()` skips the value after any flag; `flag()` returns `true` then `readJson(true)` crashes
  - `dir` computed before the command is known
- **F9 (done). Inquiry route says one thing and does it.** The documented order matches the code (sitekit.json address wins,
  `LEAD_TO_EMAIL` is the fallback): `.env.example` is corrected. With no address at all, the handler answers with a
  plain error and never calls Resend with a sentence as recipient. Resend failures keep their status for the log.
  - `.env.example` precedence reversed; "the address on <host>" sent as a recipient; Resend error swallowed
- **F10 (done). Surplus goes.** Old per-client intake branches (masthead, brand/logo, sendTarget, custom/enabled flags,
  clientName), `SiteInput`, unused internal exports (`oneLine`), `phoneFits`/`PHONE_WIDTH`/`TOOL_TZ` if only tests use
  them, one-line JSON re-export wrappers. Kept on purpose: `secret` (the sealed door-code type) and the guest-email
  gate: they are the enforcement point of Jake's rulings for any site that adds codes or guest emails.
  `leaks` with no declared secrets says so and exits non-zero.

## Status and where the work differs from the log (kit 0.4.0)

| Fix | Done | Differently, and why |
|---|---|---|
| F1 | yes | The warning is silenced inside the hook (module scope of `bin/hooks.mjs`). `bin/register.mjs` stays: it is the package export tools use, and the CLI imports it instead of calling `register` a second time. Tool template engines also moved to `>=22.18.0`. |
| F2 | yes | `src/intake/profiles.mjs` stays (it is the `./intake` export) but now only derives from `profiles.json` through a JSON import, so the browser form and Node read one file without a fetch. Intake with one fixed variant is a scalar (`variant`), several is `variants`; `tool` is `intake: null`. The str intake names the settings its answers must fill (`requires: ["homes"]`) so no profile branch is left in `answers.mjs`. The intake form saves page slugs, not label text; old label answers still work because the reader slugs them. |
| F3 | yes | `checkSettings(raw, banned)` takes the digest list as a second argument so tests use a made-up number. The digest hashes the 10 digits (leading 1 dropped), so any way of writing the number matches. |
| F4 | yes | `modules.inquiry` (a copy of `inquiry.enabled`) is gone too. `facts.file` is checked by a template test against the import path, since an import path cannot be dynamic. `phoneFits` stays (README documents it as the browser check) but takes the width. |
| F5 | yes | A page with no starter route is a `note` line from `new` and `check`, not a failure, and only for pages the site itself lists. Defaults that had no route (`privacy`, `terms`, `reviews`) left the profile page lists; they stay in the registry so they are named when asked for. A route can carry a module switch (`/areas` hides with `areaPages`). Starter pages still name their own folder routes (`/inquire`, `/book`): the folder is the route. |
| F6 | yes | Managed files mirror the site tree under `files/`. The tool profile opts out of the CI file (`unmanaged`) because it has no lint or build script. The filler fills every non-binary file (so `.env.example` is covered) and adds a `__TIME_ZONE__` token. `vercel-ignore.sh` changed bytes (its header), and `ci.yml` is now compared by `check`: a live site that upgrades runs `files --write` or lists them in `keepOwnFiles`. |
| F7 | yes | `looksLikeCode` reads camel case and separators as words and is slightly wider than the old lists (also `passcode`, `token`, `secret`, `key`, whole-word `pin`). |
| F8 | yes | Uses Node's `util.parseArgs` with every flag declared. |
| F9 | yes | No address anywhere answers 503 and logs why; with a `save` function wired the lead is still kept. |
| F10 | mostly | Done except: the two one-line JSON wrappers in `templates/{client,community}/src/lib/content.ts` stay (they carry the content types, not only a cast). `fact()` was also removed (unused). `phoneFits` kept, see F4. |

## Measured

| | Before (0.3.0) | After (0.4.0) |
|---|---|---|
| Code files (`git ls-files` by the extension list) | 85 | 86 |
| Code lines | 3,744 | 4,012 |
| of which tests | 729 lines | 906 lines (+21 tests: 78 to 99) |
| of which code, not tests | 3,015 lines, 77 files | 3,106 lines, 72 files |

The code went up by 91 lines because the page registry, the profile table and the rules moved into data and a few small modules took over what lived in five different files; the intake dead branches came out (about 150 lines of intake markup and engine). The `profiles.json` file grew from 105 to 155 lines.

Duplicate copies removed: the CI workflow (template twin), the tool `vercel.json` (constant `TOOL_VERCEL`) and its third `"public"` default, the intake fonts (2 files plus licence), the four `routes.ts` files (now registry data), two managed-file lists, three of four slug functions, the second launch-switch implementation, Booking.com-no-pets in four places (now one channel table), four code-detection regexes (now one), the house time zone in five places (now one default), the phone width constant.

Special cases left, each with why it stays:

| Special case | Why it stays |
|---|---|
| Honeypot field `company`: a filled one answers ok and drops the lead | Intended; one named field. |
| `bookingFor` falls back to inquiry when direct booking has no listing id | A test pins it and it is the safe default (never a Book button with nothing behind it). |
| Tool profile opts out of the CI file, takes no launch switch, no inquiry | The tool is a static page with no lint or build script and is closed for good (Jake 12/6). |
| `pageRoutes` leaves home out | Home is the site-name link and the first sitemap entry. |
| `phone.number` is checked against digests in every profile | One ruling for every site. |
| `secret()` box and the guest-email gate | Kept on purpose (log F10). |
| Home and contact calls to action name their own page folder (`/inquire`, `/contact`, `/book`) | The folder is the route; the registry already checks it exists. |
| `refresh.sh` retry loop sleeps after the last failure; `git pull` and `git push` retried whole | Cheap and harmless on a nightly job; changing the shell job is outside this log. |
| Intake `engine.js` ignores localStorage and clipboard failures | A private browser must not break the form. |
| `src/tool/index.ts` still holds the page checker, vercel check, as-of line and job checker | One tool profile, one place to read; splitting it would add files without a second reason to change. |
| Template `slugify` in `_shared/src/lib/site.ts` | Templates are copied into sites and cannot import the CLI helper. |
| Cross-kit (hooks loader, flag parser, merge) copies in os-kit | Other repos; not touched here. |
