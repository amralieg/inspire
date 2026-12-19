# mtrM result: merge train M on origin/dev d3e8b1a94 (branch scratch/c98_mtrM)
q594af5c1r3 MERGED (REQ-594a, REQ-773 walk script walk594a.mjs only; code already on dev)
q594cg6r4 SKIPPED conflicts with dev's REQ-1471 design (dev refuses node suites on serverless, branch provisions node via wheel; resolving means guessing intent), REQ-594c, REQ-1471; its test_serverless_ci.py also conflicts
q594cr2 MERGED (REQ-594c, walk594c.mjs walker fix only; product code already on dev; its live rows FAIL on a walker defect, now fixed in the script)
q594df5r1c1r3 MERGED (REQ-594d, walk594d.mjs only; code already on dev)
q594ff5r4 MERGED (REQ-594f, walk594f.mjs only; code already on dev)
q595dr4 MERGED (REQ-595d, probe595d.mjs only; code already on dev)
q602r4 MERGED (REQ-602, REQ-1471 mention only, walkc104w51.mjs only; code already on dev)
q603sr3 MERGED (REQ-603, REQ-171; LaunchPage.jsx fix + journey.mjs; frontend dist conflict took dev's side then rebuilt with npm run build, committed in the merge)
q609r4 MERGED (REQ-609, walkreq609.mjs only)
q627r2 MERGED (REQ-627 and sub-rows, walk627.mjs only)
q633sr2 MERGED (REQ-633, walk633.mjs only)
q636r2 MERGED (REQ-636, walk636.mjs only)
No duplicate REQ pairs other than REQ-594c (cg6r4 vs cr2): cr2 merged, cg6r4 SKIPPED (above). No hunk edits an existing test assertion; no test file was added or changed by any merged branch (only walk scripts, LaunchPage.jsx, dist, reports).
Checks: bundle-agent-notebook.mjs leaves no diff; both notebook copies cmp-identical, 5850802 B each (<6,000,000); all 3 cells ast.parse OK; embed check (python3 agent/app_shell/embed.py check --build, from app/agent) passes "generated notebooks current".
Tests: backend/test/noCompanyNames.test.js 11 pass, 0 fail. Failures also red on dev: none seen.
Serverless proof: py suite run 598385387464636 on my-aws (sha 86c9bb16a, test_serverless_ci.py; no py test file was touched by the merges, this is a smoke of the train tip). Backend suite NOT submitted: SERVERLESS CI HOLD D-G13-14 forbids node suites on every profile, and no node test file changed; my-gcp not used for py per the hold; my-adp not used. Node proof: GitHub CI on the pushed branch (coordinator to cite).
Continuation mtrMr1: py run 598385387464636 (my-aws, sha 86c9bb16a, test_serverless_ci.py) read via get-run-output: TERMINATED SUCCESS, rc=0, 24 passed, 0 failing. Re-checked on this branch: noCompanyNames 11 pass 0 fail; notebook copies cmp-identical; bundle-agent-notebook.mjs leaves no diff. No Apps, jobs, alerts, dashboards or Genie spaces created (D-33). Backend/node suites not submitted (SERVERLESS CI HOLD D-G13-14); GitHub CI runs for scratch/c98_mtrM: none listed. Train diff is ready for the coordinator's Opus review and merge to dev; merge tip 86c9bb16a.
mtrM-train PASS py run 598385387464636 my-aws, 24 passed, train tip 86c9bb16a
DONE 86c9bb16a
