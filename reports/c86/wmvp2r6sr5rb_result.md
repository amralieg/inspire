wmvp2r6sr5rb: merge of scratch/c98_wmvp2r6sr5 into scratch/c103_merge5b (REQ-214, REQ-330, REQ-331)
Conflict: app/scripts/live_walk/mvp.mjs, two hunks. Kept both sides: the stepsSeen capture, wizardText/stepsSeen diagnostics and final-step capture, plus the --no-app untick and the --no-app guard error. reports/ and ledger changes from the merge not committed.
TEST live_walk mvpChecks.test.mjs walkmvpstart.test.mjs walk091.test.mjs: tests 19, pass 19, fail 0
TEST backend noCompanyNames.test.js: pass 11, fail 0
CHECK notebook cmp identical; bundle-agent-notebook.mjs leaves no diff; node --check mvp.mjs ok
MERGE-001 PASS merge commit 7f3545a67d9d7dd9c9c67a75395b200c112a701f on scratch/c98_wmvp2r6sr5rb
DONE 7f3545a67d9d7dd9c9c67a75395b200c112a701f
