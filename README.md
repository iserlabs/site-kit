# @iserlabs/site-kit

One engine for every new website. Each site carries one settings file, `sitekit.json`, laid over one of three profiles:

| Profile | For | Starts with |
|---|---|---|
| client | a business | home, services, work, about, inquire |
| str | homes for guests | homes, towns, good to know, book (inquiry until direct booking is bought), house rules per booking site |
| community | a community or a person | about, calendar, teachings, contact |

What every site gets from the kit instead of a hand copy: the robots file, the AI-reader file, the deploy-skip script, the repo guard, the dependency-update settings, the full-window hero rule, the inquiry route.

```
node bin/site-kit.mjs check <site>        # settings, copied files, STR facts
node bin/site-kit.mjs new <dir> --answers answers.json
node bin/site-kit.mjs prove --before <origin> --after <origin>
```

Kit updates reach a live site only when asked for that site.

## Templates and the intake form

- `templates/_shared` holds what all three profiles share; `templates/<profile>` goes over it. `new` copies both, fills `__SITE_NAME__`, `__SITE_URL__`, `__SITE_SLUG__`, `__KIT_VERSION__`, `__TODAY__`, writes `sitekit.json` and the managed files.
- A new site stays closed to crawlers until `SITE_INDEXABLE=1` is set at launch.
- `pnpm intake` serves the intake form at http://localhost:4173/intake/. "Save my answers" downloads `sitekit-answers.json`, which `new --answers` reads.

## Moving a live site onto the kit (only when Jake asks for that site)

1. Work in a worktree off origin/main. `pnpm add github:iserlabs/site-kit#vX.Y.Z`, add it to `transpilePackages`.
2. `pnpm add` can re-resolve Next's peer set and change built chunk names: keep the lockfile as the original plus only the kit's own lines.
3. Write `sitekit.json` with the site's current crawler list and grouping pinned, so nothing it serves changes. A copied file that differs from the kit goes in `keepOwnFiles`, never overwritten.
4. Build before and after with the same env and run `site-kit prove --before <a> --after <b>`: every route identical.
