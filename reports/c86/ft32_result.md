# ft32 result (branch scratch/c98_ft32, base origin/dev ba73e79be)
No code change was needed: four rows are ON-DEV, one is NOT-CODE. No live walk was done (a later walk builder does it). No App, job, alert, dashboard or Genie space was created (D-33: nothing to delete).

REQ-452 ON-DEV superseded: the refine banner was removed end to end by REQ-523 (4564a025, merged 90136e66, dist 9619dc91); the near-identical "worth Nx" lines no longer exist. Tests: backend/test/req523_noScoreRefine.test.js (routes gone, valueAnswers still binds) + frontend/test/ui/req523_524.ui.test.mjs (no banner, no Apply/Keep). Run on dev: backend 15/15 pass (with the two value-totals files below); UI 14/14 pass (3 UI files).
REQ-453 ON-DEV 35ba5cf9 (pencil next to the name, value box clear of text), 4d8cb820 (FX-38b card value note). Test: frontend/test/ui/valueDialogUx.ui.test.mjs U5 (pencil follows the name, box overlaps no text, 2 widths, LTR and RTL) + cardDefects.ui.test.mjs. Run: valueDialogUx + req523_524 + valueOverlap UI files, 14/14 pass.
REQ-454 ON-DEV 510aadcf (FX-34) and e2793d7c (RC11K5-K03b, server all-runs total). Tests: backend/test/valueTotalsOverlap.test.js, valueTotalsMeasured.test.js ("the run counts 10M once", "mergeRuns counts the same pool of money once across runs", "shared use case says who it shares with") + frontend/test/ui/valueOverlap.ui.test.mjs. Backend 15/15 pass; UI included in the 14/14 above.
REQ-455 NOT-CODE: a process rule (open the App for Amr only at the final all-green RC). Later overridden by REQ-470 (open the App at the first final-rc deploy). It is a coordinator deployment ask, with no code path to test.
REQ-456 ON-DEV b93a05ee (identity holds every permission up front), 68ccfffb, ecbc6f64, d186f960e (USE CATALOG + USE SCHEMA on the Inspire and data catalogs, account users + the App's service principal). Tests: backend/test/catalogAccess.test.js, implementIdentity.test.js ("REQ-456/458 USE CATALOG and USE SCHEMA before SELECT"), appReadsBlocking.test.js. Run: 61/61 pass.

Not worked on: live walks for these rows (later walk builder); the ledger status flip is for the coordinator.
Local runs only (3 files each); the coordinator runs full CI on serverless.
DONE 74be7b6d9
