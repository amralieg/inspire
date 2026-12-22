#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
# REQ-1042: no tracked reports/ file may name a real catalog.
python3 scripts/ledger_publish.py --check-reports ..
# REQ-0809, REQ-0812, REQ-1278, REQ-1347, REQ-1105: when RELAY_REPORT names a relay report file, every relay gate must pass on it.
if [ -n "${RELAY_REPORT:-}" ]; then python3 scripts/relay_report_check.py --report "$RELAY_REPORT"; fi
