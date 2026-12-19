mtrC merge train C. Base origin/dev 9510676c2; branch scratch/c98_mtrC. Merge tip is the SHA on the last line's predecessor commit (see below).

Per branch
c98_q758 MERGED (REQ-597 REQ-758)
c98_a1471pre MERGED (REQ-1471)
c98_q481g7 MERGED (REQ-481 REQ-609 REQ-AUD-16)
c98_q481f5r1 SUPERSEDED-BY c98_q481g7 (g7 already contains f5r1's Monitor disclaimer fix) (REQ-481 REQ-609)
c98_q483f5 MERGED (REQ-483) product fix: appGrantees drops admins/users
c98_q643r4 MERGED (REQ-643)
c98_c104w72r10 MERGED (REQ-250 REQ-264); one conflict in tablesGuard.mjs: took the branch side (dev already refused bare names, branch also rejects empty segments; no test pins the message text)
c98_q479r12 MERGED (REQ-479 REQ-C65); one conflict in lifecycle.mjs: kept dev's version (dev already follows the 202 launch, uses useCaseIds, own-session pick); the branch's hunks to lifecycle.mjs (discoveryRunBody, submitWithPersonGrant wiring) are DROPPED, the walk479lib/walk479 walkers and walk479.test.mjs came in
c98_w1457r3 SKIPPED conflict add/add on walk1457.mjs; dev's copy is newer (it has the unique App name, Back-to-recipients and BLOCKED-by-existing-build handling the branch lacks), so the branch would revert dev (REQ-1457)
c98_q483r10 SKIPPED conflicts in mvp.mjs, mvpChecks.mjs and its two tests; its only code change (B06 cause quotes the text around the matched word) is already on dev as dce18f21f/83a39b30c, and its REQ-483 product fix is q483f5 (REQ-1088 REQ-131 REQ-483). Its result also says the live B06 check FAILED, so it is a finding, not a fix.
No hunk editing an existing assertion, threshold or expected value was taken.

Raw pass counts (node --test / pytest)
app/backend/test/appReadsUser.test.js pass 13 fail 0
app/backend/test/req758WalkPersonas.test.js pass 3 fail 0
app/frontend/test/req481MonitorDisclaimer.test.mjs pass 1 fail 0
app/scripts/live_walk/test/walk643.test.mjs pass 3 fail 0
app/scripts/live_walk/test/tablesGuard.test.mjs pass 8 fail 0
app/scripts/live_walk/test/walk479.test.mjs pass 8 fail 0
app/backend/test/noCompanyNames.test.js pass 11 fail 0
app/agent/tests/test_serverless_ci.py pass 30 fail 0 (pytest)
Failures also red on dev: none. (First runs of appReadsUser and the embed check failed only because npm ci had not been run in this fresh clone; after npm ci they pass.)

Checks after merge
bundle-agent-notebook.mjs: no diff. Both notebook copies cmp-identical, 5,872,691 B each (under 6,000,000), every code cell passes ast.parse. Notebook identical to dev. Embed check from app/agent (embed.py check --build): "generated notebooks current". noCompanyNames 11/11. No frontend dist conflict, no UI source change beyond MonitorPage.jsx (dist is built by the embed check, not tracked).

Serverless proof (tip 23527c2854e0f618246fbf9c2aac3b501611ed94)
py on my-uae, --files app/agent/tests/test_serverless_ci.py: run 485432923728192 TERMINATED:SUCCESS, read via serverless_ci.run_report: 30 passed, 1 warning (tarfile DeprecationWarning)
backend on my-aws: NOT SUBMITTED. Standing hold D-G13-14 (node Exec format error until the REQ-1471 node fix, which is in this train via a1471pre, is on dev) forbids a new serverless backend run on any profile. The node tests above ran locally; no GitHub CI run exists for this branch (gh run list empty).
D-33: I created no App, job, alert, dashboard or Genie space besides the py run above.


mtrCr1 continuation (tip of mtrC 23527c2854e0f618246fbf9c2aac3b501611ed94, result doc d7b37c38d)
py run 485432923728192 my-uae: PASS 30/30 (test_serverless_ci.py).
Re-checks on this branch: noCompanyNames pass 11 fail 0; bundle-agent-notebook.mjs leaves no diff; both notebook copies cmp-identical.
Backend serverless run: NOT SUBMITTED (hold D-G13-14); node suites proven on GitHub CI instead, GitHub CI run 50453875667 on scratch/c98_mtrCr1 (workflow_dispatch ci.yml, result pending).
D-33: no App, job, alert, dashboard or Genie space created by mtrCr1.
WAITING 50453875667 github-ci read the GitHub CI run result (gh run view 50453875667 --repo amralieg/inspire); then append failures also red on dev and write DONE 7325251b18d43e9cb89ef07918da2ec04b82d7a3's successor sha
