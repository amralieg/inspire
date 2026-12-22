#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
# REQ-1011 REQ-1141 REQ-1163 REQ-1304 REQ-1315: a relay report named in RELAY_FILE must pass every relay_check rule.
if [ -n "${RELAY_FILE:-}" ]; then python3 scripts/relay_check.py all HEAD < "$RELAY_FILE"; fi
