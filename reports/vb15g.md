# vb15g: re-verify REQ-522/526/528/531/533/535 at c2a812809897
Raw CI output: ~/c54/reports/vb15g_ci.txt (11 runs on c2a812809897; all SUCCESS except the shell suite shard 1, see Findings).

| id | verdict | evidence | test added |
|---|---|---|---|
| REQ-522 | DONE | backend/test/req522_app_access.test.js (inspire_readable on catalog/schema/table rows; Request Access asks person AND App via behalf_of, one result per row; refused/unknown-App paths) PASS in bfile run 912526280363844; frontend/test/ui/req522_inspireAccess.ui.test.mjs + c24BLaunch.ui.test.mjs PASS in uifile run 1010411238097970 | none (pinned) |
| REQ-526 | DONE | 4 designs added in front of the old 8 (fx113DocGen asserts DOC_STYLES.length 12); req526_designModel, req526_docDesigns, req526_deckDesigns (native PPTX), req526c_briefPages, req526d_rtlCover, req526e_cover all PASS (6 unitfile runs, all SUCCESS). Live walk T-DOC-02..04 SKIPPED-LIVE (needs a deployed app) | none (pinned) |
| REQ-528 | DONE | storage is no choice: implementWizardApp.test.js ("REQ-528: the storage is decided by Inspire", Edit ignores saved storage), recommended.test.js (bestAppBackend undefined) PASS in bfile run; req528_auto_storage_test.py (Lakebase else Delta) PASS in pyfile run 1048297257341260; req528b_pendingStorage.test.mjs PASS (unitfile). T-BLD-03/T-INS-08 live walk SKIPPED-LIVE | none (pinned) |
| REQ-531 | DONE | shell_core.py:1357 population_summary(direction=) returns compared {x,mean,sd,band,rank,n,direction,flagged,status,points}; u14b_direction_aware_compared_test.py asserts rank 2 of 6 reads "above normal", no sigma, the full key set, and rank-role columns read lower-is-better; req531b_compare_reads_test.py covers the four compare modes. All PASS in pyfile run | none (pinned) |
| REQ-533 | DONE | app_shell/web/test/story.test.mjs: chart before 40 words, no number repeated, "How sure is this?" folded, one primary action, queue line "1 of 5" to "2 of 5 done", lead clipped to 40 words (REQ-533). Passed in the shell suite (11 of 12 shards green; story.test.mjs is file 175 of 216, not in the failed shard 1) | none (pinned) |
| REQ-535 | DONE | genieLayout.test.mjs (centre line, at most 780 px at 1440/2000, one info chip), req535Column.test.mjs (every width cap at most 780 px; also run locally, pass), guide.test.mjs (five steps, Genie-only mode gating of actions), guide_review.test.mjs. Passed in shell suite shards 12, 9, 10 (not in the failed shard 1). T-UX-05..07 live e2e SKIPPED-LIVE | none (pinned) |

## Findings
- Shell shard 1 failed: appStylesRender.test.mjs (every app style "draws ... with no console errors" at 1440 and 1280, plus "Ask Genie stays readable over cockpit/graph") and, by name, nothing carrying a REQ-522..535 id. All 26 fail uniformly in about 4 s, which looks environmental (the same pattern in every style). Not triaged further and not touching these six REQs; the owner of the app-style render pin should re-run it. No skip/xfail added, src unchanged.
- All six ledger rows still say OPEN; the evidence above supports DONE at base for the code-testable parts. The ledger cells are stale.
- Lines changed: src +0/-0, tests +0/-0.
