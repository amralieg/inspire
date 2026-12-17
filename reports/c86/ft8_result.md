# ft8 result (branch scratch/c98_ft8, base origin/dev e098fb28f)
REQ-823 ON-DEV 77a74ebe3 + 91a1f5ad8 (more colour in PDF, hard colour stops); test app/frontend/test/c44Colour.test.mjs (with r824_valueChartsKinds.test.mjs: 5/5 pass)
REQ-824 ON-DEV 92c56d5c2 + a9cf4e0a9 + b9ca63f85 (value icons per kind, lead chart per use case); test app/frontend/test/r824_valueChartsKinds.test.mjs (in the 5/5 above)
REQ-825 ON-DEV 5ad2e74e7 + 6b1083dfb + 279730539 (person AND service principal read probe, request person|inspire); tests app/backend/test/sec01_at5_picker.test.js + req826RequestAccessCopy.test.js (5/5 pass); UI app/frontend/test/ui/w45AccessStates.ui.test.mjs + req825RunCheck403.ui.test.mjs REQ-825/826 case (3 of the 4 UI cases pass)
REQ-826 ON-DEV 66df94dca + 5ad2e74e7 + 09b49d473 + 6b1083dfb (refusal names Request Access first or other tables; green/red grid); same tests as REQ-825
REQ-827 ON-DEV 715d0552e + a9cf4e0a9 (503 retry for idempotent SQL submit via busyRetry.isBusy + sqlStatements.isIdempotentSql); test app/backend/test/w46Retry503.test.js + metricViewFallback.test.js (21/21 pass). Closing grep: the only statement-submit site is backend/lib/sqlStatements.js:118, which passes idempotent
OBSERVED, not mine, not edited: app/frontend/test/ui/req825RunCheck403.ui.test.mjs "ISS-C85-02 REQ-406 ... Permission Required" FAILS on origin/dev e098fb28f: dialog innerText is "Permission Required ... Advanced / Request access / Try again" and lacks /GRANT SELECT ON SCHEMA/ (the grant is behind the REQ-658 Advanced button). Belongs to REQ-406/REQ-658; needs a decision on the test or the dialog.
No code changed, no App/job/alert/dashboard/Genie space created (D-33: none to delete). No live walk (per brief).
DONE 1b5534aa5
