#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name, or when any commit in origin/dev..HEAD (or $PREMERGE_RANGE) names a private name (REQ-336; needs
# INSPIRE_LEDGER_PRIVATE_NAMES). Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
bash scripts/range_leak_check.sh "${PREMERGE_RANGE:-origin/dev..HEAD}"
