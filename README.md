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
