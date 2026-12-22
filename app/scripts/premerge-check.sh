#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
# REQ-031: a ledger row newly set DONE needs live-walk evidence (a browser walk record for generated-App rows).
git -C .. show HEAD^:app/docs/requirements/ledger.md > "${TMPDIR:-/tmp}/ledger_base.md" 2>/dev/null || : > "${TMPDIR:-/tmp}/ledger_base.md"
python3 scripts/done_walk_check.py docs/requirements/ledger.md --base "${TMPDIR:-/tmp}/ledger_base.md"
