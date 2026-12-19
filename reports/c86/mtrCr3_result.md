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

mtrCr2 continuation
GitHub CI run 50453875667 (scratch/c98_mtrCr1, tip 825daf4ce) FAILED. Compared job by job with the red dev run 50449055194 (dev 9510676c2, the merge-base of this train).
Also red on dev (not caused by this train): backend node suite, frontend unit suite 1/6 and 3/6, frontend browser suite 2/4 and 3/4 (1/4 and 4/4 cancelled at the 30 min limit on the train; dev has 4/4 red and 1/4 cancelled), python unit 3/10, 6/10 and 9/10, notebook/size/embed/leak checks, release gate.
Red ONLY on the train: python unit 4/10, test tests/unit/reports_catalog_literal_test.py::test_tracked_reports_name_no_real_catalog (REQ-1042). 79 hits in 21 result docs under reports/c86 that the merged branches carried (c104w72*, q479*, q481*, q643*) plus one binary screenshot that matched as a three-part name. dev has 0 hits.
Root cause: merged branches' result docs name scratch catalogs; the guard only passes on a tree where none do.
Fix (every site, closing scan: find_catalog_literals over all tracked reports/ files on this branch = 0 hits, dev = 0): replaced each catalog literal in the 21 docs with the neutral placeholder example_catalog; removed reports/c86/q481f5_shots/REQ-481_1440_review.png (evidence for REQ-481 row REQ-481_review_1440, its PASS line in q481f5r1_result.md stays; the shot is not republished). The existing guard test is the fail-first test: red on tip 825daf4ce in run 50453875667, green here (ran its two test functions directly, tracked and planted both pass). No test, assertion or threshold edited.
Checks: noCompanyNames pass 11 fail 0; bundle-agent-notebook.mjs leaves no diff; both notebook copies cmp-identical.
Not worked on: the dev-red jobs listed above (they are red on dev too), and the Medium/Low rows.
D-33: no App, job, alert, dashboard or Genie space created.
GitHub CI run 50475567676 on scratch/c98_mtrCr2 submitted to prove python unit 4/10 green; the other red jobs must match the dev-red list above.

mtrCr3 continuation
GitHub CI run 50475567676 (scratch/c98_mtrCr2, tip b5e92a97b) read job by job. python unit 4/10 (reports_catalog_literal_test, REQ-1042): success. Red jobs: backend node suite, frontend unit suite 1/6 and 3/6, frontend browser suite 2/4, 3/4, 4/4 (1/4 cancelled), python unit 3/10, 6/10, 9/10, notebook/size/embed/leak checks, release gate. Every one is in the dev-red list above (dev run 50449055194); none is new. All other jobs (python unit 0,1,2,4,5,7,8; installer; app_shell 1-4; frontend unit 2,4,5,6) pass.
No code changed in mtrCr3. No new serverless run submitted (hold D-G13-14).
Not worked on: the dev-red jobs (red on dev too), Medium/Low rows.
D-33: no App, job, alert, dashboard or Genie space created.
DONE 5e595dd06fac47d955e2eccc4a2eefdc3f0afa75
