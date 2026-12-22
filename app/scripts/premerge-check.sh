#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
python3 scripts/nb_freeze_check.py --repo ..
python3 scripts/one_rc_check.py --repo .. --version "${RC_VERSION:-}"
python3 scripts/scratch_install_check.py --installed "${INSTALLED_APPS:-}" --scratch "${SCRATCH_APPS:-}"
