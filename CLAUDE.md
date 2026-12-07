# site-kit: repo facts

- One engine for every new website: `sitekit.json` per site, four profiles (client, str, community, tool) in `src/settings/profiles.json`: that one file holds each profile's defaults, template layers, intake questions, page registry (slug -> label, route) and starter settings. Add a profile there plus a `templates/<name>` folder.
- Jake's rulings it encodes: memory `site-kit-rulings-2026-12-06`. Kit updates reach a live site ON REQUEST ONLY.
- Sites fetch it like web-kit: `github:iserlabs/site-kit#vX.Y.Z`, TypeScript source, so the site lists it in `transpilePackages`.
- `pnpm test`, `pnpm typecheck`, `pnpm lint` must be green before a tag. Tags are immutable; a fix is a new tag.
- `bin/site-kit.mjs` runs the TS source (Node 22.18 or later; CI and .nvmrc run 24) through `bin/hooks.mjs` (no build step).
- Code only: no client data, photos, codes or secrets here. No AI co-author lines in commits.
- Plan and proofs: ~/Claude/_reports/create-site-kit-2026-12-06/.
- Managed files (CI, deploy-skip script, repo guard, renovate) live once in `files/`, laid out as in a site; a profile can opt out in `unmanaged`.
- The banned phone list holds SHA-256 digests only: never write a real number into code, tests or commits.
- A setting either changes what a site does or does not exist; settings the kit reads are declared in `SiteSettings`.
