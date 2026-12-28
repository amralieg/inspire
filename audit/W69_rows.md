# W69 ledger audit (chunk 2), base 6e5263f0

Read-only audit by code and test reading; no tests were run. MET = src and a covering test exist (a live walk may still be pending). Paths under app/ (fe = frontend/src, ft = frontend/test).

id | verdict | src file:line | test | note
---|---|---|---|---
REQ-442 | MET | fe/components/CalculateValueDialog.jsx:175,199,412 | ft/ui/valueCalcNow.ui.test.mjs::C1 | live walk W14 pending
REQ-444 | SUPERSEDED | fe/lib/resultsView.js:2-9 | ft/ui/resultsNav.ui.test.mjs | by REQ-568 (Assets folded into Overview)
REQ-448 | MET | backend/lib/valuePlausibility.js:27; valueTotals.js:47-49 | backend/test/valuePlausibility.test.js; valueSanityBound.test.js | live check of real numbers
REQ-449 | MET | CalculateValueDialog.jsx:174-189 | ft/ui/valueDialogUx.ui.test.mjs::U1 |
REQ-450 | PARTIAL | fe/components/valueWizard/Steps.jsx:74-89 | ft/ui/valueDialogUx.ui.test.mjs::U2,U2b | amount follows drag; Running total deliberately held until release (RC7W-W4-04). Contradicts ledger text; owner to pick
REQ-451 | MET | fe/lib/valueWizard.js:38 | ft/ui/valueDialogUx.ui.test.mjs::U3; c44Units.ui.test.mjs |
REQ-452 | SUPERSEDED | (banner removed) | ft/ui/req523_524.ui.test.mjs | by REQ-523
REQ-453 | MET | fe/components/UseCaseNameEditor.jsx:9 | ft/ui/fx87RenamePencil.ui.test.mjs | overlap is visual: confirm live
REQ-454 | MET | backend/lib/valueTotals.js:123-154; valueOverlap.js | backend/test/valueTotalsOverlap.test.js |
REQ-456 | MET | installer/inspire_setup.py:1640,1673,1692 | installer/test/test_setup.py::CatalogAccessTest | live install pending
REQ-457 | MET | fe/lib/implementWizard.js:56-61 | ft/ui/buildWizardStandard.ui.test.mjs | walk W18a pending
REQ-457a | MET | fe/components/BuildChoice.jsx:7-9 | ft/ui/buildWizardStandard.ui.test.mjs::1 |
REQ-458 | MET | installer/inspire_setup.py:1692-1715 | installer/test/test_setup.py (use_catalog/use_schema grants) | live install pending
REQ-459 | MET | backend/lib/useCaseAssets.js:2 | backend/test/useCaseAssets.test.js |
REQ-460 | MET | backend/implementRoutes.js:2105-2162 | backend/test/implementUninstallShared.test.js | walk W18a pending
REQ-471 | NEEDS-LIVE | installer/inspire_setup.py:2188,2268 | installer/test/test_gateway_models_grants.py | walk on a gateway-enforced workspace plus other profiles
REQ-472 | PARTIAL | backend/lib/valueReview.js:97; implementRoutes.js:2905-3051 | backend/test/valueAnchorReview.test.js; ft/ui/valueDialogReq472.ui.test.mjs | code+tests present; ledger lists aws RED until rc.2-m, live walk outstanding
REQ-473 | MET | fe/lib/moneyParts.js:2; measureSettings.js:33 | ft/ui/valueDialogReq472.ui.test.mjs::D3,D4 |
REQ-474 | PARTIAL | valueReview.js; fe/components/valueWizard/StepFactors.jsx:32-52 | valueAnchorReview.test.js::T7,T9; valueDialogReq472::D6 | code+tests present; live walk of Kinds step
REQ-475 | MET | backend/lib/modelAccess.js:62-70; fe/components/valueWizard/FormulaBar.jsx | backend/test/appModelsGateway.test.js; ft/ui/valueFormulaLine.ui.test.mjs | live check on gateway-only workspace
REQ-476 | MET | backend/lib/valueDriversCalc.js:12,29 | backend/test/valueDriversCount.test.js |
REQ-477 | OUT | none | none | process ask
REQ-478 | SUPERSEDED | installer/inspire_setup.py:936 | backend/test/resultTableManaged.test.js; fx91NoSpText.test.js | by REQ-518 (SEC-01). Residual: ledger shows raw "app-xxxx <app>" on Build step (w20 AMBER), not located in code
REQ-479 | SUPERSEDED | installer/inspire_setup.py:936-948 | backend/test/fx69cGrantOrder.test.js | by REQ-518; intent covered by 483/593; owner decision
REQ-480 | PARTIAL | fe/components/ValueTotalsPanel.jsx:159; backend/lib/valueReview.js:179-195 | ft/ui/valueAllRunsPanel.ui.test.mjs; backend/test/valueRunReview.test.js | totals-only, AI-reviewed met; "20+M" display removed by REQ-594i
REQ-481 | MET | backend/lib/valueDisclaimer.json; fe/components/ValueDisclaimer.jsx:6 | backend/test/valueDisclaimerSource.test.js; ft/ui/valueDisclaimerFooter.ui.test.mjs | placement changed by REQ-576
REQ-482 | MET | fe/components/BusyNote.jsx; CalculateValueDialog.jsx:305,331,405 | ft/ui/busyNote.ui.test.mjs | timing live
REQ-483 | PARTIAL | fe/pages/ImplementWizard.jsx:2511,3369 | ft/ui/buildNeverBlocked.ui.test.mjs | UI never blocks and has one-click grant; one-click grant on a really owned table needs live proof; REQ-593 L7g says build waits for access
REQ-485 | MET | fe/components/QualityBarChip.jsx:15-30 | ft/fx87BelowBarReason.test.mjs; ft/ui/fx87CardValueCta.ui.test.mjs |
REQ-486 | MET | fe/components/BuildStarting.jsx:6-12 | ft/ui/fx88BuildDialogStays.ui.test.mjs | w20 cover not observed (page <1s)
REQ-487 | MET | fe/components/ValueTotalsPanel.jsx:158-171 | ft/ui/valueAllRunsPanel.ui.test.mjs |
REQ-488 | MET | ValueTotalsPanel.jsx:248-262 | ft/ui/fx89RunValueBoxes.ui.test.mjs | red vs neutral colour contradiction (REQ-576 vs row): owner to settle
REQ-489 | MET | ValueTotalsPanel.jsx:139-163; ValueDisclaimer.jsx:1-9 | ft/ui/valueDisclaimer.ui.test.mjs |
REQ-490 | SUPERSEDED | fe/components/results/ResultsNav.jsx:15-27 | ft/ui/fx90ReviewTabs.ui.test.mjs | by REQ-504/568: tabs Use cases + Overview
REQ-492 | MET | fe/components/valueWizard/FormulaDiagram.jsx:3 | ft/ui/fx96ValueVisuals.ui.test.mjs::V1 |
REQ-495 | MET | ConfidenceMeter.jsx; ValueCharts.jsx | fx96ValueVisuals.ui.test.mjs::V2,V2b |
REQ-496b | MET | fe/components/valueWizard/StepSave.jsx | ft/ui/fx102SaveNoScroll.ui.test.mjs | quick live check 1280x800
REQ-497 | MET | fe/lib/valueLabels.js:19-20 | ft/ui/valueCalcNow.ui.test.mjs::C3,C5 | D-uae-02b label after reload (FX-103)
REQ-510 | PARTIAL | declutter L1-L6 pages | ft/ui/req510*.ui.test.mjs | word-count proxies only; subjective, needs design check
REQ-514 | MET | fe/lib/implementWizard.js:38-41 | ft/ui/req514Wizard.ui.test.mjs |
REQ-515 | NEEDS-LIVE | n/a | n/a | e2e S1-S10 on an installed rc

## Counts
MET 27, PARTIAL 6 (450, 472, 474, 480, 483, 510), SUPERSEDED/OUT 6 (444, 452, 477, 478, 479, 490), NEEDS-LIVE 2 (471, 515), NOT MET 0. Total 41.

## Built
None. No row is a code-fixable gap without a decision or workspace:
- REQ-450: freeze is a deliberate later change (RC7W-W4-04); reverting needs the owner to say which wording wins. Fix, if chosen: render liveTotal instead of `held ?? liveTotal` at Steps.jsx:89, with a new test reading the total mid-drag.
- REQ-488: red vs neutral colour is contradictory between rows; owner decision.
- REQ-478 raw "app-xxxx" on Build step: the location was not found in code; needs a live look to find the string.
- REQ-483: needs a live grant on an owned table.

## Ledger hygiene (coordinator, via publisher)
Rows 444/452/490 to SUPERSEDED, 478/479 superseded by REQ-518, 480 text stale on "20+M", and stale src pointers on 486/487.
