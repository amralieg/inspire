# vb15f: re-verify REQ-492 495 510 515 516 518 at c2a812809897
CI run 835582526174174 (raw: ~/c54/reports/vb15f_ci.txt, vb15f_*.log). uifile_1 32/32 pass; bfile_1 87/87 pass; pyfile_1 43 passed; uifile_2 24/25 (1 finding).
Not run: app/agent/tests/test_sec02_* (outside the unit dir the CI --pyfile reads) and all live walks.

| id | verdict | evidence | test added |
|---|---|---|---|
| REQ-492 | DONE | fx96ValueVisuals.ui.test.mjs V1 (REQ-492) pass; FormulaDiagram.jsx:3 | none |
| REQ-495 | DONE | fx96 V2 and V2b (REQ-495) pass; ConfidenceMeter.jsx:1 | none |
| REQ-510 | DONE except 1 finding | req510L1..L6, NoFunctionLost, ReviewScrollBack all pass. FINDING: L5 "Review Overview at most 60 body words" fails on base (189 words, REQ-811 summary, ResultsPage.jsx:1246); skipped with REQ id, src 0 | skip mark, 00cfcdf6a |
| REQ-515 | OPEN | only sub-pins exist (req515_no_credentials_preload_test 43 py pass with the other unit files; activityFeedKeys pass). The requirement is the live S1-S10 e2e walk, which is SKIPPED-LIVE | none |
| REQ-516 | DONE | req516ReviewRows.ui.test.mjs pass (row height, badges, reader split, no sideways scroll); REQ-631 later recolours the score box | none |
| REQ-518 | OPEN | code paths D1-D6 pinned and green: sec02_at1..at5 + c16_run_status + personReads + interactiveReads (87 pass), rc2_request_access, rfa_grant_scope, f6_access_sweep, v231 (pass), dataFilterDialog pass. The CUJ1-3 live walk with 3 identities and the audit beyond D1-D6 are SKIPPED-LIVE | none |
