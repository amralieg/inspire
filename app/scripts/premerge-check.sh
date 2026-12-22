#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
[ -z "${REPORT_TSV:-}" ] || python3 scripts/blocked_tsv_check.py $REPORT_TSV
[ -z "${RELAY_TEXT:-}" ] || python3 scripts/blocked_relay_check.py $RELAY_TEXT
python3 scripts/test_assertion_guard.py --repo .. --base HEAD^1
[ -z "${BEAT_REPORT:-}" ] || python3 scripts/beat_report_check.py $BEAT_REPORT
[ -z "${BEAT_FILE:-}" ] || python3 scripts/report_deadline_check.py $BEAT_FILE --match "^beat" --by "${BEAT_BY:-18:10Z}" --need cause
[ -z "${WALK_REPORT:-}" ] || python3 scripts/report_deadline_check.py $WALK_REPORT --match "^walk800c" --by "${WALK_BY:-18:15Z}" --need "\\b(DONE|BLOCKED)\\b" --forbid extension
[ -z "${SPAWN_LOG:-}" ] || python3 scripts/builder_cap_check.py $SPAWN_LOG
[ -z "${SWEEP_LOG:-}" ] || python3 scripts/selfwake_check.py $SWEEP_LOG ${SWEEP_NOW:+--now $SWEEP_NOW}
[ -z "${LEDGER_REPORTS:-}" ] || python3 scripts/report_open_defect_check.py $LEDGER_REPORTS
python3 scripts/merge_decided_tests_guard.py --repo .. --rev HEAD
[ -z "${LEDGER_STRICT:-}" ] || python3 scripts/superseded_open_check.py
python3 scripts/feature_done_deadline_check.py --deadline 2026-12-14T19:00Z
