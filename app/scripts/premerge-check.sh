#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
# D-SIZE: the notebook may not grow more than 100 KB in one merge.
python3 scripts/notebook_budget_check.py --repo .. --base HEAD^1 --rev HEAD
# D-ONE-RC, D-TEST14, D-C74-1: release, install-target and amr-asks gates (each runs only when its input is set).
bash scripts/release-gate.sh
