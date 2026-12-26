#!/usr/bin/env bash
# Run before merging any branch into dev or main: fails when the merged tree adds a root entry (for example reports/)
# or a company name. Usage: from the repo root, after the merge and before the push: bash app/scripts/premerge-check.sh
set -euo pipefail
cd "$(dirname "$0")/.."
node --test backend/test/repoRoot.test.js backend/test/noCompanyNames.test.js
# REQ-294: a merge commit must keep every notebook line either parent added since the merge base.
python3 scripts/merge_notebook_guard.py --repo .. --rev HEAD
added=$(git diff --relative --name-only --diff-filter=A HEAD^1 HEAD -- 'walks/*.md' 2>/dev/null || true)
reports=$(printf '%s\n' $added | grep -E 'report\.md$' || true)
[ -z "$added" ] || (cd scripts && python3 coordinator_conduct_check.py walkfail $(printf '../%s ' $added))
[ -z "$reports" ] || (cd scripts && python3 coordinator_conduct_check.py walkreport $(printf '../%s ' $reports))
