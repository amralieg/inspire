#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js backend/test/notebookContract.test.js
python3 scripts/check_repo_root.py
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
python3 scripts/conduct_check.py gates scripts/test/conduct_fixture --self-test
(cd scripts/test && python3 -m unittest test_conduct_check test_coord_conduct_check test_req_1158_1160_1206_gates test_frozen_tests_check)
python3 scripts/frozen_tests_check.py
if [ -n "${CONDUCT_STATE:-}" ]; then python3 scripts/builder_host_probe.py "$CONDUCT_STATE"; fi
if [ -n "${CONDUCT_STATE:-}" ]; then python3 scripts/conduct_check.py gates "$CONDUCT_STATE"; fi
python3 scripts/test_assertion_guard.py --repo .. --base HEAD^1
python3 scripts/ledger_publish.py --check
python3 scripts/dev_green_gate.py "${DEV_GREEN_RESULTS:-}" ..
if [ -n "${DECK_PPTX:-}" ]; then python3 scripts/deck_check.py "$DECK_PPTX"; fi
if [ -n "${LEGAL_DOC:-}" ]; then python3 scripts/legal_doc_check.py "$LEGAL_DOC" ${LEGAL_COMPETITORS:+--competitors "$LEGAL_COMPETITORS"}; fi
python3 scripts/release_squash_check.py --self-test
if [ -n "${RELEASE_SQUASH_BASE:-}" ]; then python3 scripts/release_squash_check.py "$RELEASE_SQUASH_BASE" HEAD "${RELEASE_WALKED_TREE:?}" "${RELEASE_PRIVATE_NAMES:?}"; fi
if git describe --exact-match --tags HEAD 2>/dev/null | grep -q rc; then python3 scripts/ledger_publish.py --handover --out "${HANDOVER_LEDGER:-docs/requirements/ledger.md}" --dev-ref "${HANDOVER_DEV_REF:-origin/dev}"; fi
python3 scripts/dist_fresh_check.py --repo . --src frontend/src --src frontend/index.html --dist frontend/dist
[ -z "${REPORT_TSV:-}" ] || python3 scripts/blocked_tsv_check.py "$REPORT_TSV"
[ -z "${RELAY_TEXT:-}" ] || python3 scripts/blocked_relay_check.py "$RELAY_TEXT"
python3 scripts/rc_status.py --check
python3 scripts/merge_decided_tests_guard.py --repo .. --rev HEAD
(cd agent/agent && python3 app_shell/embed.py check && python3 gen_notebooks.py check)
