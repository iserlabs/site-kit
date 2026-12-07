# Listing profile: plan

The fifth kit profile, `listing`: one website for one home for sale (or a rental at $10,000 a month or more), plus the agent's launch kit, made from one facts file and a folder of photographer files.

## 1. What it does

- `site-kit new <dir> --profile listing --answers <answers.json>` makes a listing repo: the page builder, the launch-kit builder, the showing form's mail route, the legal pages, the search files and one `listing.json` facts file.
- Every fact on every page, PDF, Reel and email comes from `listing.json`. Each fact carries where it came from (`source`). A fact nobody has confirmed yet stays empty and shows on the page as a labeled unknown ("Unknown: property tax"), never a guess.
- `site-kit listing-check <dir>` refuses a listing that breaks a standing rule: a fact with no source, no Fair Housing notice link, an agent shown without the brokerage, Google Fonts, missing security headers, a site open to search before its launch switch, or a showing form that does not post to the kit's route or could send email before Jake approves it.

## 2. What it does not do

- It does not make the photos, the 3D tour or the opening film's AI clips. Those arrive as files (photographer folder, film clips).
- It does not send anything. The showing form's emails stay switched off until `inquiry.sendingApproved` is set with who approved it and when, and the route itself refuses to send without the matching setting on the live site.
- It does not deploy. Building writes a folder; deploying stays a separate, gated step.
- It does not judge the design. The three looks, the one revision and the photo pick are still boards Jake picks from; the kit carries the look that shipped (109 W Park Ave, "Dusk to Daylight") with its colors and fonts switchable.
- No sale projection, rental income or investment math, ever.

## 3. Built with, and why

- The proven static toolchain from 109 W Park Ave (live at 109wparkave.com): Python page and kit builders, Node scripts that print PDFs through headless Chrome, ffmpeg for Reels and loops. It already shipped twice (9 Voorhis Point, then 109 W Park Ave), so lifting it carries no new risk. Not rebuilt on Next.js (decision made, not reopened).
- The kit's CLI (Node) for `new` and `listing-check`, so a listing repo is made and checked the same way as every other kit site.
- pnpm for the Node side; a plain `requirements.txt` for the Python side.

## 4. The flow

1. Intake form (profile picked first): address, price and its as-of date, agent, brokerage, agent email and phone, domain, photographer name and the photo license confirmation.
2. `site-kit new` writes the repo with `listing.json` filled from the answers; everything else stays a labeled unknown.
3. Facts and photos go in (`listing.json`, `source/orig/`).
4. The page builds, the kit builds (brochure, sign rider, table card, QR codes, three Reels, carousel, agent email), `listing-check` runs, then launch flips the search switch.

## 5. The look

The 109 W Park Ave design as shipped (film first, the film settling into a framed window, the two-homes opening, chapters, the lot explorer, specifications, gallery, agent, showing form). Its eight named colors and its two typefaces are set in `listing.json` (`design.colors`, `design.fonts`); the tints and layout belong to the look. Fonts are self-hosted (Newsreader and Instrument Sans, both under the Open Font License, ship with the template).

## 6. Where data lives

| What | Where |
|---|---|
| Every fact, its source, every line of copy, photo picks and order, film shot list, kit plan | `listing.json` in the listing repo |
| Photographer files | `source/orig/` in the listing repo (never in the kit) |
| Film clips and loops | `film/` and `site/film/` in the listing repo |
| Built site and kit | `live/` (rebuilt every time, never edited by hand) |
| The template and its builders | `templates/listing/` in the kit |

The kit itself holds code and fonts only: no client data, photos or secrets.

## 7. Other ways considered

| Option | Why not |
|---|---|
| Rebuild on Next.js like the other profiles | Already decided against: the static site is proven, faster to make, and the kit PDFs and Reels are Python and Node scripts anyway |
| Keep copying the last listing repo by hand | That is how 9 Voorhis became 109 W Park: every name and number found and replaced by hand, with misses |
| One template per design (three looks) | Three copies drift; one look with switchable colors and fonts, plus boards for new looks, stays maintainable |

## 8. How we know it worked

- Tests (vitest): the template fills with no leftover placeholder, `listing-check` fails each bad fixture for the right reason, the intake asks the listing questions.
- The proof: scaffold 109 W Park Ave from a `listing.json` written from its own repo's facts, build it into a temp folder, and compare the page, the kit page and the kit's file set with what is live. Every difference is listed in `docs/listing-profile-proof.md`, fixed or explained.

## 9. Build order

1. This plan.
2. `templates/listing`: the facts loader, then the page, legal, search files, kit page and deliverable builders, each lifted from 109 with its literals replaced by `listing.json` lookups.
3. CLI: `new --profile listing`, `listing-check`, the intake questions, the profile defaults.
4. Tests.
5. The 109 proof, fixing every content difference.
6. README section, version 0.4.0, commit, push the branch.

## 10. How to undo

Everything is on the branch `feat/listing-profile`; nothing is merged or deployed. To undo: delete the branch. After a merge: revert the merge commit and tag a new version; sites already pinned to an older kit tag are untouched (kit updates reach a site only on request).
