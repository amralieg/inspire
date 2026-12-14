# fixwalkplan (C77-WALK-PLAN-ONE-RUN)
- Root cause: app/scripts/live_walk/journey.mjs W08_review, default branch (no --plan merge) clicked "Deselect all" then ticked only the first "Run" checkbox, so a 4-run plan launched 1 table.
- Fix: the Review plan choice moved to planRuns.mjs `choosePlanRuns(page, plan)` (no playwright import, so a dry-run test can load it). Default clicks "Select all" (every planned run ticked); `--plan merge` unchanged; `--plan first` keeps the old one-run behaviour. W08 RAG: default PASS only when ticked == planned; result now also has runsPlanned.
- Sites: the only "Deselect all" in app/scripts/live_walk was journey.mjs:133. Closing grep `grep -rn "Deselect all" app/scripts/live_walk` -> only planRuns.mjs (the explicit `first` branch) and a test comment/fixture. No other live_walk script ticks or deselects plan runs.
- Test: app/scripts/live_walk/test/journeyplan.test.mjs (journey.mjs had no dry-run test; new file, 4-run fixture mirroring RunsPlanStep).
  - Before (default branch = old behaviour): `✖ default plan keeps all 4 planned runs ticked` actual { ticked: 1, planned: 4 }; `✖ re-ticks`; pass 1 fail 2.
  - After: pass 3 fail 0. noCompanyNames.test.js: pass 9 fail 0.
- Lines (src, tests): +15/-6 src (journey.mjs +5/-6, planRuns.mjs +10), +18/-0 tests.
- Not done: no live walk (non-goal). Skipped: nothing destructive. Note: node_modules in the clone is a symlink to a sibling's (untracked/ignored).
DONE d6c647831c88c67cb003a5fc65d20bc5930889d3
