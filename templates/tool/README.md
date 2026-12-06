# __SITE_NAME__

An internal tool on the kit's tool profile (site-kit __KIT_VERSION__). One static page, closed to every crawler, rebuilt on a JindoBox timer; the page says when its numbers were taken.

- `snapshot.mjs`: reads the source, writes `data/snapshot.json`.
- `pnpm build`: writes `public/index.html` (fails if the page breaks the tool check).
- `pnpm check`: settings, noindex, "as of" line, phone width, the job.
- `job.json`: the schedule. Install on the box: `site-kit tool-check .` prints the one `install-job.sh` line.
