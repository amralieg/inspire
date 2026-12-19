# merge13b result
Merged: git merge --no-ff origin/scratch/c98_merge13 onto origin/dev (11d51e68a). Merge13's own list: 26 branches merged, 14 groups skipped for source conflicts (q0847/n, q089r4/q091r4/q092r2, q1170m/r11, q1177r10, q1257, q175r5, q248n/rb, q298); not retried here.
Conflicts: 45 files, all app/frontend/dist/assets (generated). Resolution: dev side, then regenerated. No source conflicts, no test hunks dropped.
Regeneration: npm ci + npm run build in app/frontend (ok); embed.py write (needed npm ci in app_shell/web); gen_notebooks.py write; bundle-agent-notebook.mjs leaves no diff.
Checks: both notebook copies cmp-identical, 5872672 B each (under 6,000,000); embed check passes; generated notebooks current.

Tests (raw): noCompanyNames 11/11; d6RunPlans 23/23 (first run 10/23 failed only on missing express, fixed by npm ci in app/); c66Wave812Labels+focusJourney 27/27; v164_settings_decisions (pytest) 35/35; dataFiltersCheck+tablesGuard+walk141 19/19; walk311+c40LabelWiz.ui 4/4. No failures, so no dev comparison needed.
Apps/jobs created: none.
Merge commit (code): 9e8d9fd59; reports/ stripped from the merge.
DONE 9e8d9fd59adcc185825998459c561640d355c7e9
