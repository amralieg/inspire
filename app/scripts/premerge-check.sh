#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
# D-G46-8: every walk record under walks/*/hygiene.json must pass the walk hygiene rules.
python3 scripts/check_walk_hygiene.py --glob 'walks/*/hygiene.json'
