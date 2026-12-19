# mtrOr1: continues mtrO (branch scratch/c98_mtrOr1, from scratch/c98_mtrO tip 268e83c77)

(Rows below copied from mtrO_result.md.)


## Per branch
- c98_q663r3 MERGED (REQ-663; walk script only)
- c98_q754c27r4sr9 MERGED (REQ-754-c27, REQ-753; conflicts in the two thin notebooks and frontend dist: took dev side, ran embed write + gen_notebooks write + bundle script + npm run build, committed in the merge)
- c98_q755c27r2 MERGED (REQ-755-c27; walk script only)
- c98_q758 MERGED (REQ-758; create_walk_personas.sh + test)
- c98_q761c27 SUPERSEDED-BY dev 5f5e55642 (REQ-761-c27 already on dev: --classic-node-type, cap 8 workers; merge conflicted in 5 hunks of serverless_ci.py, no intent to guess)
- c98_q768r7 MERGED (REQ-768; valueCasePlan.js + valueCasePlanLiveBasis test)
- c98_q770sr4 MERGED (REQ-770; walk script only)
- c98_q776r3 MERGED (REQ-776; walk script only)
- c98_q777r3 MERGED (REQ-777; walk script only; its result row is FAIL, the branch result ends DONE)
- c98_q780r2 MERGED (REQ-780; walk script only)
- c98_q782r3 MERGED (REQ-782; walk script only; its result row is FAIL, the branch result ends DONE)
- c98_q784r6 MERGED (REQ-784; walk441 script + test; the REQ-784 code was already on dev)
No duplicate REQ families among the 12. No test assertion, threshold or expected value was changed by any merged hunk (v130UseCase only gains two assert lines).

## Checks after the merge
- bundle-agent-notebook.mjs leaves no diff; embed check: app_shell.b64 and pins match; gen_notebooks: current.
- Both notebook copies cmp-identical, 5,851,400 B each (under 6,000,000); every cell of all 3 notebooks passes ast.parse.
- npm run build in app/frontend done; dist rebuilt and committed in the q754c27r4sr9 merge.

## Raw pass counts (local, one file at a time)
- backend/test/noCompanyNames.test.js 11 pass 0 fail
- backend/test/v130UseCase.test.js 23 pass 0 fail
- backend/test/req758WalkPersonas.test.js 3 pass 0 fail
- backend/test/valueCasePlanLiveBasis.test.js 12 pass 0 fail
- scripts/live_walk/test/walk441.test.mjs 2 pass 0 fail
- agent/tests/test_req753_754_deep_value.py 5 pass 0 fail (pytest)
Failures also red on dev: none seen.

## Serverless proof for tip 55ceb6ca7
- py, my-gcp: run 268106900694714 (test_req753_754_deep_value.py)
- backend, my-aws: NOT submitted. The serverless CI hold (D-G13-14, REQ-1471 node fix not on dev) bars new node-suite runs on any profile and overrides the brief. No GitHub CI run exists for this branch (gh run list empty), so the node suites are proven only by the local passes above.
- my-adp not used.

Not worked on: Opus review of the train diff and the merge to dev (coordinator).

## mtrOr1 continuation
- Run 268106900694714 (my-gcp, py): FAILED, a product/test failure, not infrastructure. 4 pass, 1 fail: test_discovery_run_calls_the_shortlist_deep_value, "ModuleNotFoundError: No module named 'tests'" at test_req753_754_deep_value.py:49. Root cause: `from tests._agentload import` only resolves with cwd app/agent; every other agent test uses `from _agentload import` (tests/conftest.py puts the tests dir on sys.path). Reproduced from the repo root (1 failed, 4 passed) before the fix.
- Fix 744b3488b: line 49 now `from _agentload import agent_ast`; no assertion changed. Closing grep: `grep -rn "tests\._agentload" app --include='*.py'` gives 0 sites. After the fix: 5 pass 0 fail from the repo root and 5 pass 0 fail from app/agent. noCompanyNames 11 pass 0 fail; both notebook copies cmp-identical; bundle-agent-notebook.mjs leaves no diff.
- Serverless proof for 744b3488b: py on my-aws, run 1059114420180209 (test_req753_754_deep_value.py). Backend suite on my-aws still NOT submitted: the serverless CI hold (D-G13-14, REQ-1471) bars node suites; no GitHub CI run exists for this branch.
- No App, job, alert, dashboard or Genie space was created (D-33).
- Not worked on: Opus review of the train diff and the merge to dev (coordinator).

## mtrOr2 continuation
- Run 1059114420180209 (my-aws, py, sha 744b3488bf2e, test_req753_754_deep_value.py): TERMINATED SUCCESS (read with databricks jobs get-run-output). This closes the only failing proof of the train.
- Next step named by mtrOr1 was "merge scratch/c98_mtrOr1 to dev after Opus review". NOT done by this builder: my rules bar any push to dev and mtrO says the coordinator merges after the Opus review of the train diff. Branch scratch/c98_mtrOr2 (same code as mtrOr1 plus this file) is ready for that review.
- Backend/node suites: still not submitted on serverless (CI hold D-G13-14, REQ-1471); no GitHub CI run exists for this branch.
- No App, job, alert, dashboard or Genie space created (D-33). No new code changes in mtrOr2.
- Not worked on: Opus review of the train diff and the merge to dev (coordinator).
DONE 3abc55817
