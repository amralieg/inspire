# devp12 result (REQ-1454 harvest, rows REQ-595a..e), base origin/dev 11d51e68a
All five rows have a screen: their existing tests run on serverless; the live walk is at the final build (REQ-AUD-16).
Runs on my-adp, pinned to 11d51e68ad54dd5a1022a42cc67d80acfdfc00e9:
- backend suite, files c47pin_REQ-595e.test.js, implementWizard.test.js: run 472968854308732
- frontend suite, files req595Count, req595aPhoneSort.ui, implementDiagnostics.ui, implement.ui, access.ui, selfService.ui, req520_p3.ui, c24StrategyDoc.ui, review.ui, req512SortHeaders.ui: run 150426596236312
Per-row verdicts follow once both runs end (rows 595a/b: frontend run; 595c/d: frontend + backend implementWizard; 595e: backend pin + implementDiagnostics.ui).
WAITING 472968854308732,150426596236312 my-adp read both runs' output (databricks runs get-output), write one line per REQ with raw pass counts, commit, push, then DONE
