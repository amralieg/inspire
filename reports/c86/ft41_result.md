# ft41 result (checked on origin/dev 148f51493)
REQ-531 ON-DEV f61b7b7da (compare reads), a99219024 (fail-first test), population_summary returns structured compared {x,mean,sd,band,rank,n,direction,flagged,points} at shell_core.py:1364; tests u14b_direction_aware_compared_test.py + req531b_compare_reads_test.py + test_req539_focus_spec.py: 22 passed
REQ-537 ON-DEV umbrella: One by one wizard in Focus.jsx (722c7b188..bbd008061, 7ac103eea); node focus.test.mjs + focusSpec.test.mjs: 18 passed. focusJourney.test.mjs NOT run (needs a Playwright chromium, absent on this Arclet: 18 launch errors, not a code failure). Sub-rows REQ-542 and REQ-543 stay OPEN in the ledger and are not in this task.
REQ-538 ON-DEV 119ed697c (Help me choose wizard), 89c2176c2 (toolbar); frontend test/ui/helpMeChoose.test.mjs: 11 passed. helpMeChoose.ui.test.mjs NOT run (needs Playwright chromium, same cause).
REQ-539 ON-DEV 722c7b188 (focus spec schema + validator); test_req539_focus_spec.py (inside the 22 passed above) + web focusSpec.test.mjs (inside the 18 passed above)
REQ-540 ON-DEV 7ac103eea, 509ac7967, 77e5c3ecc (focus designer G1-G5); req540_focus_designer_test.py + req542_public_focus_spec_test.py: 13 passed (after installing sqlglot into a venv outside the repo)
Hygiene: node --test backend/test/noCompanyNames.test.js 11 pass. No source change, so no notebook or bundle diff.
Not done: no live walk (a later walk builder does that). Ledger status cells still say OPEN/LOCAL; the coordinator owns that edit. Created no Apps, jobs, alerts, dashboards or Genie spaces.
DONE 9a7138f1c
