# mtrN result (merge train N, base origin/dev d3e8b1a94, merge tip 5269a8e32)

Severity source: the original briefs (yreq650/651/653 = Low, yreq657 = Medium) and q648r2's own result (Medium). The ledger is not on this machine; REQ-641/643/644/646/647/655/658 severity unknown, treated as eligible (they add walk scripts or tests only, no product code).

## Per branch
c98_q641r5 MERGED REQ-641 (walk641.mjs, walk641Verdict.mjs, backend/test/walk641.test.js, reports; no product code)
c98_q643r4 SUPERSEDED already on dev, 8402053e8 (REQ-643 walker and results carried to dev); merge was a no-op for code. REQ-643
c98_q644sr3 MERGED REQ-644 (walk644.mjs, reports)
c98_q646r3 MERGED REQ-646 (walk646.mjs, reports; fix itself already on dev)
c98_q647r5 MERGED REQ-647 (journey.mjs +14 lines, reports; fix itself already on dev)
c98_q648r2 SKIPPED REQ-648 is a Medium feature per its own result; only product hunk is RunsPage.jsx (Next best run line) plus its test hunk in w75Runs648.ui.test.mjs. Not merged, hunk named: RunsPage.jsx 4 lines, w75Runs648.ui.test.mjs +8
c98_q650r4 SKIPPED REQ-650 is Low (yreq650); walk650.mjs only serves it
c98_q651r2 SKIPPED REQ-651 is Low (yreq651); walk651.mjs only serves it
c98_q653r4 SKIPPED REQ-653 is Low (yreq653); hunks named: 7 Value*.jsx components text-sm change (8 files) and T-653-02 in c40wr_wrval.value.test.mjs; no assertion edited
c98_q655r5 MERGED REQ-655 (walk655.mjs, reports; fix already on dev)
c98_q657r2 SKIPPED REQ-657 is Medium (yreq657); walk657.mjs serves it (its REQ-658 part is covered by c98_q658r2)
c98_q658r2 MERGED REQ-658 (walk658.mjs, reports; fix already on dev)
No duplicate-REQ groups among these 12 (q657 and q658 both mention REQ-658; q658r2 is the one merged).
No conflicts. No existing test assertion, threshold or expected value changed by any merged hunk.

## Checks after the merge
- node scripts/bundle-agent-notebook.mjs (app/): empty diff, git status clean (the two "is the agent file" lines are informational)
- embed: python3 agent/app_shell/embed.py check --build (app/agent): rc 0, "generated notebooks current", "app_shell.b64 and the notebook pins match the repo" (needed npm ci in agent/app_shell/web first; node_modules untracked)
- notebooks: cmp identical; 5,850,802 B each (< 6,000,000); every code cell passes ast.parse (0 failures)
- frontend dist: no UI change merged, no rebuild needed
- backend/test/noCompanyNames.test.js: 11 tests, 11 pass, 0 fail
- backend/test/walk641.test.js (only test file added or changed by a merged branch): 2 tests, 2 pass, 0 fail
- Failures also red on dev: none observed

## Serverless proof for tip 5269a8e32 (my-aws; no my-adp)
- py: run 21787300595917 (--files app/agent/tests/unit/embed_check_regen_hint_test.py; no .py file is touched by the train, so the related embed test stands in)
- backend: run 743864698595835 (--files walk641.test.js, noCompanyNames.test.js). REQ-1471 commits are on the base dev, so the node hold was treated as lifted; if this run fails on setup (Exec format error, npm missing) it is the known hold failure, not this train.

## Not worked on
Walk re-runs; the skipped Medium and Low hunks above.


## Serverless results (read by mtrNr1, my-aws, tip 5269a8e32)
- py run 21787300595917: SUCCESS, rc=0, 2 passed, 0 failed (embed_check_regen_hint_test.py)
- backend run 743864698595835: SUCCESS, rc=0, node_pass 13, node_fail 0, node_skipped 0 (noCompanyNames 11 + walk641 2). The node hold did not bite.
- Created no App, job, alert, dashboard or Genie space (nothing to delete).

DONE 5269a8e32
