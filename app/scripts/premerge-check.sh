#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
python3 scripts/conduct_check.py gates scripts/test/conduct_fixture --self-test
if [ -n "${CONDUCT_STATE:-}" ]; then python3 scripts/conduct_check.py gates "$CONDUCT_STATE"; fi
python3 scripts/test_assertion_guard.py --repo .. --base HEAD^1
python3 scripts/dev_green_gate.py "${DEV_GREEN_RESULTS:-}" ..
[ -z "${BEAT_REPORT:-}" ] || python3 scripts/beat_report_check.py $BEAT_REPORT
[ -z "${LEDGER_REPORTS:-}" ] || python3 scripts/report_open_defect_check.py $LEDGER_REPORTS
