#!/bin/bash
# The JindoBox job (job.json): take the snapshot, build the page, push; Vercel deploys on push.
# Each outside step waits for the network and tries 3 times, so a failed push is reported, never hidden.
set -euo pipefail
cd "$(dirname "$0")"
try() { local i; for i in 1 2 3; do "$@" && return 0; sleep 60; done; echo "FAILED after 3 tries: $*" >&2; return 1; }
try git pull --ff-only
node snapshot.mjs
pnpm build
pnpm check
git add data public
if git diff --cached --quiet; then echo "no change"; exit 0; fi
git commit -m "snapshot $(TZ=America/New_York date '+%Y-%m-%d %-I:%M %p')"
try git push
