# devp12r2 result (continues devp12r1) (REQ-1454 harvest, rows REQ-595a..e), base origin/dev 11d51e68a
All five rows have a screen: their existing tests run on serverless; the live walk is at the final build (REQ-AUD-16).
Runs on my-adp, pinned to 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9:
- backend suite, files c47pin_REQ-595e.test.js, implementWizard.test.js: run 472968854308732
- frontend suite, files req595Count, req595aPhoneSort.ui, implementDiagnostics.ui, implement.ui, access.ui, selfService.ui, req520_p3.ui, c24StrategyDoc.ui, review.ui, req512SortHeaders.ui: run 150426596236312
Per-row verdicts follow once both runs end (rows 595a/b: frontend run; 595c/d: frontend + backend implementWizard; 595e: backend pin + implementDiagnostics.ui).
Original my-adp runs 472968854308732 (backend) and 150426596236312 (frontend): INTERNAL_ERROR/FAILED, no test ran. Root cause is REQ-1471 (open, High, serverless CI runner): backend task runs 669362291278647/479055387055190 = "OSError: [Errno 8] Exec format error: 'node'"; frontend task runs 328902992949313/643955430958998 = "FileNotFoundError: No such file or directory: 'npm'". Infrastructure, not a product failure in the rows.
Resubmitted once at the same SHA 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9 on my-gcp (before Governor 17 03:29Z barred new my-gcp submits; these two were already submitted, no further ones): backend 638143640155990, frontend 942546711768498.
No App, job, alert, dashboard or Genie space created (D-33 nothing to delete).
my-gcp runs 638143640155990 (backend) and 942546711768498 (frontend), read via jobs get-run-output (task runs 23509974702862, 258217826159823, 337037193782777, 756995483719326): all FAILED with "RuntimeError: no test files selected" at serverless_ci_runner.py:152, no test ran. Root cause: the submitter passed bare names ("c47pin_REQ-595e,implementWizard"), but collect() fnmatches the full path or basename, so a name without "*" or the extension matches nothing. Submission error, not a product failure; correct globs are e.g. "c47pin_REQ-595e.test.js,implementWizard.test.js".
A corrected resubmit would not help: the same files on my-adp already failed before running on REQ-1471 (backend "Exec format error: 'node'", frontend missing 'npm'), and origin/dev b27a6ed39 only makes the runner refuse npm suites with a clear message; npm is still absent. No further resubmit on my-gcp (Governor 17); my-adp hits the same error.
REQ-595a BLOCKED REQ-1471 (frontend suite cannot run on serverless: no npm); my-adp 150426596236312, my-gcp 942546711768498; walk at final build
REQ-595b BLOCKED REQ-1471 (frontend suite, same runs)
REQ-595c BLOCKED REQ-1471 (frontend + backend implementWizard, runs 150426596236312, 472968854308732, 638143640155990)
REQ-595d BLOCKED REQ-1471 (frontend + backend implementWizard, same runs)
REQ-595e BLOCKED REQ-1471 (backend c47pin pin needs node; runs 472968854308732, 638143640155990)
No App, job, alert, dashboard or Genie space created (D-33 nothing to delete). No code changed.
BLOCKED REQ-1471: serverless CI has no npm/node, so these node/frontend suites cannot run there; rerun the five rows with globs "*.test.js"-style names once REQ-1471 gives serverless npm
--- devp12r2c1 (continues devp12r2; Governor 18 re-brief) ---
Serverless node-suite submits stay held (D-G13-14) and origin/dev has no npm on serverless yet (REQ-1471 OPEN), so node suites are proven on GitHub CI for this branch plus a local targeted run.
Local, node v24, pinned to branch base 11d51e68a: backend c47pin_REQ-595e.test.js + implementWizard.test.js = 95 tests, 95 pass, 0 fail; frontend test/req595Count.test.mjs = 8 tests, 8 pass, 0 fail. Browser (.ui) files need playwright, left to GitHub CI.
GitHub CI workflow_dispatch run 50454696799 on scratch/c98_devp12r2c1 (https://github.com/amralieg/inspire/actions/runs/50454696799). No App, job, alert, dashboard or Genie space created (D-33 nothing to delete).
--- devp12r2c1r1 (continues devp12r2c1; GitHub CI run 50454696799 read) ---
Run 50454696799 on scratch/c98_devp12r2c1 @ 612ce7a67 ended failure overall: backend node suite 4789 tests, 4778 pass, 8 fail; frontend unit 1/6 4778 pass of 4786-ish with 1 fail (REQ-570 overall rows), unit 3/6 liveWalkDryRun timeout, browser 2/4 and 4/4 two fails each, browser 1/4 cancelled. Every failing test is in a file outside the 595 rows (root-tree/leak checks, genie text, parseExactJson, REQ-570, C47-B12, GR-5, T-592-UI-01, REQ-003 scroll, catalog sign-in refusal); no 595 row test failed. Not product failures of these rows, not fixed here.
REQ-595a TESTS-PASS GitHub CI 50454696799: "595a: value 5, none, 9 sorts ..." and "T-595a-phone ... Sort by select reorders" and "T-595-01 list opens on value a year" green; local req595Count 8/8; walk at final build (REQ-AUD-16)
REQ-595b TESTS-PASS GitHub CI 50454696799: "595b: one built and one failed reads 1 MVP built", "595b: two failed builds never read as MVPs built", "REQ-595: both builds failed reads 0 MVPs built" green; walk at final build
REQ-595c TESTS-PASS GitHub CI 50454696799: "a build whose job ended before go/inspire picked the version up says so ... (REQ-595c)" green; local implementWizard 95/95; walk at final build
REQ-595d TESTS-PASS GitHub CI 50454696799: "the diagnostics Report issue control shows the App ring at 3:1 or more ... (REQ-595d)" green; walk at final build
REQ-595e PASS GitHub CI 50454696799 backend node suite: "REQ-595e: the report names step, error class, message code, versions, states and timings, and carries no URL, email, host or path" green; local c47pin 95/95 shared run
REQ-1471 STILL-OPEN serverless node fix not on dev; no serverless node submit made (D-G13-14); node suites proven on GitHub CI instead
REQ-AUD-16 honoured: no live walk now, screens walked at the final build
No App, job, alert, dashboard or Genie space created (D-33 nothing to delete). No code changed.
DONE 90fc44fc7
