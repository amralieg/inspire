# devp12r1 result (continues devp12) (REQ-1454 harvest, rows REQ-595a..e), base origin/dev 11d51e68a
All five rows have a screen: their existing tests run on serverless; the live walk is at the final build (REQ-AUD-16).
Runs on my-adp, pinned to 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9:
- backend suite, files c47pin_REQ-595e.test.js, implementWizard.test.js: run 472968854308732
- frontend suite, files req595Count, req595aPhoneSort.ui, implementDiagnostics.ui, implement.ui, access.ui, selfService.ui, req520_p3.ui, c24StrategyDoc.ui, review.ui, req512SortHeaders.ui: run 150426596236312
Per-row verdicts follow once both runs end (rows 595a/b: frontend run; 595c/d: frontend + backend implementWizard; 595e: backend pin + implementDiagnostics.ui).
Original my-adp runs 472968854308732 (backend) and 150426596236312 (frontend): INTERNAL_ERROR/FAILED, no test ran. Root cause is REQ-1471 (open, High, serverless CI runner): backend task runs 669362291278647/479055387055190 = "OSError: [Errno 8] Exec format error: 'node'"; frontend task runs 328902992949313/643955430958998 = "FileNotFoundError: No such file or directory: 'npm'". Infrastructure, not a product failure in the rows.
Resubmitted once at the same SHA 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9 on my-gcp (before Governor 17 03:29Z barred new my-gcp submits; these two were already submitted, no further ones): backend 638143640155990, frontend 942546711768498.
REQ-595a PENDING frontend run 942546711768498 (TESTS-PASS expected only if it runs; walk at final build)
REQ-595b PENDING frontend run 942546711768498
REQ-595c PENDING frontend 942546711768498 + backend 638143640155990
REQ-595d PENDING frontend 942546711768498 + backend 638143640155990
REQ-595e PENDING backend 638143640155990 + frontend 942546711768498
No App, job, alert, dashboard or Genie space created (D-33 nothing to delete).
WAITING 638143640155990,942546711768498 my-gcp read each run's task output (databricks jobs get-run, then get-run-output per task run id); if setup fails again with the REQ-1471 node/npm error, mark rows BLOCKED citing REQ-1471 (no resubmit on my-gcp; my-adp hits the same error), else write one line per REQ with raw pass counts, then DONE
