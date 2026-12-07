# W74 ledger audit (chunk 7), base 6e5263f0a

Static audit by reading source and tests; no suite was run beyond the targeted files below. Paths are under app/. The ledger copy marks every row OPEN; many rows have code and tests already (ledger status is stale).

id | verdict | src file:line | test | note
---|---|---|---|---
REQ-801 | PARTIAL -> MET after commit | frontend/src/lib/implementWizard.js (appStatusRows), :2828 failureChoices | frontend/test/req801AppFailOptions.test.mjs; c43BuildFailOptions.test.mjs | Build failure had options; a failed/crashed live App now lists options. NEEDS-LIVE: forced App deploy failure on Implement page
REQ-802 | MET | frontend/src/lib/uninstallMany.js:3; backend/implementRoutes.js:2105 | frontend/test/ui/req802UninstallMany.ui.test.mjs; backend/test/implementUninstallMany.test.js | bulk uninstall with one confirm
REQ-803 | PARTIAL | frontend/src/components/startWizard/CatalogGrid.jsx:26 | frontend/test/ui/c46CatalogSettles.ui.test.mjs; backend/test/c25Scale600.test.js | only catalog spinner + 600 use cases; 5K tables / 20x50 / 20 sequential runs is live-only (NEEDS-LIVE)
REQ-804 | MET | frontend/src/pages/RunsPage.jsx:48,156 | backend/test/c43QueueMove.test.js C43-Q1/Q2 | Move-up button not confirmed in UI
REQ-805 | MET | startWizard/StartWizard.jsx:389; RunsPlanStep.jsx:153 | frontend/test/ui/c43WizChoose.ui.test.mjs | "Run all N selected" plus explainer
REQ-806 | PARTIAL | docs/testing/production_readiness.md | c806LogHygiene, c806CodeHygiene, w37AuditAllowlist, c44AuthzMatrix | plan exists; 23/42 rows GAP (live drills)
REQ-807 | NOT MET | none | none | human action (squash push); depends on all rows; secret_scan.py exists
REQ-808 | MET | frontend/src/lib/docgen/storyParts.js:42 | frontend/test/c44ExecSummary.test.mjs; c33PdfFit.test.mjs | quality of story NEEDS-LIVE (read a generated PDF)
REQ-809 | MET | docgen/agentPptx.js:265; xlsxDoc.js:116 | frontend/test/c44Prio.test.mjs (a),(b) | PDF catalog not checked
REQ-810 | MET | docgen/designs/ucCharts.js:345 | c44Prio.test.mjs (c),(d); c44Wave.test.mjs (c) | UC part label
REQ-811 | MET | inspire_lib.py:36848 claim_run_seq; shared/useCaseId.mjs:15 | agent/tests/unit/test_req811_ucid.py; backend/test/req811Ucid.test.js | shown everywhere: NEEDS-LIVE
REQ-812 | PARTIAL | docgen/designs/ucCharts.js:345-373 | frontend/test/c44Wave.test.mjs (a)-(d) | leader line in comment/code, no explicit leader test; owner OK on wireframe pending (AUD-19)
REQ-813 | MET | ucCharts.js:345-373; shared/useCaseTier.mjs:5 | c44Tier.test.mjs (e); c44Wave.test.mjs (a) | third name is Explore (superseded by 813a)
REQ-813a | MET | shared/useCaseTier.mjs:5 | c44Tier.test.mjs (a) | Invest, Plan, Explore, Investigate
REQ-814 | MET | pages/ResultsPage.jsx:745,1899 | frontend/test/ui/c44TierFilter.ui.test.mjs | filter replaces priority pills
REQ-815 | MET | components/TierBadge.jsx:5; results/UseCaseRow.jsx:100 | c44TierFilter.ui.test.mjs; c44Tier.test.mjs (d) | UseCaseCard not separately tested
REQ-820 | MET | docgen/agentPdf.js:762; agentPptx.js:208; docxDoc.js:156 | frontend/test/c44OnePage.test.mjs | PDF, PPTX, Word
REQ-821 | MET | lib/targetKpi.js:120; agent/agent/app_shell/web/src/format.js | frontend/test/c44NoDecimals.test.mjs | generated docs not covered by a no-decimals test
REQ-821b | MET | lib/targetKpi.js:123,133 | frontend/test/req821bCompact.test.mjs | stale test title in c44NoDecimals
REQ-822 | PARTIAL | installer/inspire_setup.py:2080,2380 | installer/test/test_c44_grant_verify.py | App SP grant+verify done; walk-identity fixture grant script not found (live/manual)
REQ-823 | MET | docgen/agentPdf.js:239; ucCharts.js | frontend/test/c44Colour.test.mjs | saturation >= 0.08
REQ-824 | MET | lib/valueModel.js:62-90 | frontend/test/r824_valueChartsKinds.test.mjs T-824-01/02 | distinct presentation = chart set/order
REQ-825 | MET | startWizard/CatalogGrid.jsx:18,29; DataStep.jsx:66 | frontend/test/ui/w45AccessStates.ui.test.mjs | green/amber/red
REQ-826 | PARTIAL -> MET after commit | backend/server.js:2613,2615 (launch refusal copy) | backend/test/req826RequestAccessCopy.test.js; w45AccessStates.ui.test.mjs | refusal said "take them off ... ask the owner", now "Request Access ... or choose other tables". NEEDS-LIVE: colours and launch error on a real unreadable table
REQ-827 | MET | backend/lib/sqlStatements.js:13,120 | backend/test/w46Retry503.test.js | idempotent POST retried
REQ-828 | MET | components/CheckAccessNow.jsx:6 | frontend/test/ui/checkAccessNow.ui.test.mjs | 
REQ-829 | PARTIAL | scripts/ledger_publish.py:182-199 | agent/tests/unit/ledger_walk_gate_test.py | gate works; walk verdict is evidence-cell text, not a column
REQ-830 | MET | lib/runPlanner.js:8,181; RunsPlanStep.jsx:85 | frontend/test/ui/c44SelectButtons.ui.test.mjs T-830-01 | Match path has no UI test
REQ-AUD-04 | PARTIAL | DataStep.jsx:46; lib/startWizard.js:107 | frontend/test/ui/c33WizA1Start.ui.test.mjs | wizard Data-step notice exists (ledger "NOT BUILT" is stale); no app-load scan, Match/MVP/Value not covered
REQ-AUD-06 | NOT MET | none | none | A/B/C cross-user scenarios not an always-run catalog
REQ-AUD-08 | NOT MET | none | none | process: show a deployed use-case App to the owner
REQ-AUD-11 | OUT (process) | none | none | show executive PDFs before ship; gate on REQ-563
REQ-AUD-12 | PARTIAL | lib/consultantSaved.js:1; ValueTotalsPanel.jsx:230 | none REQ-tagged | delegates to REQ-594k; NEEDS-LIVE Value page
REQ-AUD-14 | NOT MET | none | none | Drive deck, not a repo artifact (NEEDS-LIVE/human)
REQ-BIG-01 | MET (static) | backend/lib/sqlStatements.js:155 | backend/test/bigRetryScreens.test.js x3 | NEEDS-LIVE: 529-use-case run on a warehouse
REQ-E2E-01 | NEEDS-LIVE | n/a | none | one live chain Discover to run MVP
REQ-UPG-01 | PARTIAL | lib/runCurrency.js:3 | req507ValueStory WZ6-D/F; c36RunCurrency.ui; c33Wz5ValueAdjust WZ5-D | only value/story/currency fallbacks; no v1.6.0 fixture upgrade test for sessions, use cases, docs, MVP jobs (NEEDS-LIVE install-over)

## Counts (37 rows)
MET 22 (incl. REQ-BIG-01 static) ; PARTIAL 10 (801, 803, 806, 812, 822, 829, AUD-04, AUD-12, UPG-01, 826 before fix) ; NOT MET 5 (807, AUD-06, AUD-08, AUD-14 + 11 OUT counted below) ; OUT 1 (AUD-11) ; NEEDS-LIVE 1 primary (E2E-01), many others carry a live check.
Verdicts as of base SHA; after the two commits 801 and 826 are MET in code.

## Commits (2 of max 6 built)
- REQ-826 -> see git log (app: REQ-826 ...). fail: `AssertionError [ERR_ASSERTION]: The input did not match the regular expression /Request Access to each first, or choose other tables you can read/` ; pass: `ℹ pass 6 ℹ fail 0` (with c33Fail1ReviewLaunch, c32Stab1). src +0/-0 net (2 lines reworded).
- REQ-801 -> see git log (app: REQ-801 ...). fail: `ℹ pass 1 ℹ fail 1`; pass: `ℹ pass 3 ℹ fail 0` (with c43BuildFailOptions). src +4.

## Not built (code-fixable, listed by impact)
1. REQ-UPG-01 (high): fixture-based v1.6.0 -> rc.7 reader test across sessions/use cases/docs/MVP rows; needs tracing of backend and frontend readers.
2. REQ-AUD-04 (med): run /api/run/check on entry to Match, MVP and Value; reuse DataStep notice.
3. REQ-803 (med): synthetic 5K-table / 20x50 / 20-run bounded-call test.
4. REQ-812 (low-med): explicit leader-line test.
5. REQ-829 (low): real walk-verdict column; REQ-AUD-06 (low): A/B/C catalog scenarios; REQ-AUD-12 (low): consultantSaved test.
6. REQ-822 walk-identity grant script; REQ-807 read-only squash-readiness script.
