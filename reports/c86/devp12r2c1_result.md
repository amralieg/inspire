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
REQ-595a PENDING local req595Count 8/8 pass; browser files in GitHub CI run 50454696799 (frontend shards); walk at final build (REQ-AUD-16)
REQ-595b PENDING local req595Count 8/8 pass; GitHub CI run 50454696799; walk at final build
REQ-595c PENDING local implementWizard 95/95 pass (with c47pin); frontend .ui files in GitHub CI run 50454696799; walk at final build
REQ-595d PENDING same as REQ-595c
REQ-595e PENDING local c47pin_REQ-595e 95/95 pass (shared run with implementWizard); GitHub CI run 50454696799
REQ-1471 STILL-OPEN not fixed on dev, no serverless node submit made (D-G13-14); not this brief's code
REQ-AUD-16 honoured: no walk now, screens walked at the final build
GitHub CI workflow_dispatch run 50454696799 on scratch/c98_devp12r2c1 (https://github.com/amralieg/inspire/actions/runs/50454696799). No App, job, alert, dashboard or Genie space created (D-33 nothing to delete).
WAITING 50454696799 github-ci read the run's jobs (gh run view 50454696799 --repo amralieg/inspire --json jobs), turn each row PASS or FAIL from the backend job and frontend shards, then DONE
