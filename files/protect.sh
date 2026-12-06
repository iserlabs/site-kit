#!/usr/bin/env bash
#
# Apply branch protection to a repo's `main`.
#
# NOTE: Enforced branch protection on PRIVATE repos requires a paid GitHub plan
# (Team for orgs). On the free plan this returns HTTP 403 and protection stays
# convention-based (see docs/DEPLOY.md). Run this once the org is on Team.
#
# Prereq: gh CLI authenticated with admin on the repo + org on GitHub Team.
# Usage:  bash scripts/protect.sh iserlabs/<your-repo>
set -euo pipefail

REPO="${1:?Usage: bash scripts/protect.sh <owner/repo>}"

gh api -X PUT "repos/${REPO}/branches/main/protection" \
  -H "Accept: application/vnd.github+json" \
  --input - <<'JSON'
{
  "required_status_checks": { "strict": true, "contexts": ["check"] },
  "enforce_admins": false,
  "required_pull_request_reviews": null,
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false
}
JSON

echo "Protected ${REPO}@main — PRs + the 'check' CI job required, no force-push/delete."
