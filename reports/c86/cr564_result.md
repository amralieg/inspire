# cr564 result (REQ-564)

REQ-564 ALREADY-ON-DEV 66ae81432 app/frontend/test/c27xPdf.test.mjs + c27xDocx.test.mjs + c27xInfo.test.mjs: 17 tests, 17 pass, 0 fail on origin/dev 43b998d47. Fail-first proof: the same two tests (c27xPdf, c27xDocx) at 5b4a94df5 (test commit, before fix bedcde889) give 11 tests, 7 pass, 4 fail ("summary words 201 <= 80", "summary words 210 <= 80", "no Business domains heading", "no domains-list section").
Coverage: colorful chart-rich PDF with per use case charts (047a3c6db, c75cb5d5c), infographic poster (f266ada05), Word report (36b7a28c6), very short executive summary on the purpose page, no domains list (bedcde889), PPTX follows the PDF order (fe557a473).
Local gates: noCompanyNames.test.js 11/11 pass; no app code changed, so no notebook or frontend build change.
Live walk: NOT-WALKED (row is covered by generated-document unit tests; no code change here).
APP none (no code commit needed).
DONE 7472326e5
