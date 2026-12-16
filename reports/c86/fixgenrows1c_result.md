# fixgenrows1c (REQ-634 / C93-GENAPP-ROWS0, review5 CHANGES)
Base 45a9046c8. Files: app/scripts/live_walk/walk634.mjs (+~45 -3), test/walk634.test.mjs (+~22 -1).
Cleanup D-33: no workspace assets created (no Apps, jobs, alerts, dashboards, Genie spaces).
Closing grep: `git ls-files | grep -i walk634` -> walk634.mjs and its test only; `grep -rln "T-DASH-01\|walk634_gen" app/scripts` -> walk634.mjs, walk634.test.mjs. One REQ-634 walk.
Fixes: (1) T-DASH-01 (datasets via API + published-page error tiles), ALERT (exists, has schedule) and a --genie page check restored in walk634.mjs; --dash needs --warehouse (fails, never silent); every advertised flag (--genapp --dash --warehouse --genie --alert) now acts. (2) Row count uses :visible selectors.
Fail-first: 45a9046c8^ -> 11 of 23 fail (incl. Genie-first, rows only exist after Screen click); 45a9046c8 -> 9 fail (dash, alert, genie, hidden-rows); fix -> 23/23 pass.
Pre-push: noCompanyNames 9/9, notebook cmp ok, bundle script no diff. No frontend change.
R01 PASS dash/alert/genie checks restored in walk634.mjs; fail-first on 45a9046c8 (9 fail) and 45a9046c8^ (11 fail), 23/23 on fix; dry-run only, no live walk
R02 PASS visible-only row count; hidden-rows and Genie-first cases fail on parent, pass on fix
DONE 206dc643b
