# W73 ledger audit (chunk 6), base 6e5263f0a

Method: static proof only. Each row was traced with rg across app/ at the base SHA (src file and test file named). No test was run in this audit, so MET means "code and a covering test exist", not "test seen green". DONE still needs the live walk (CLAUDE.md section 2.4).

id | verdict | src | test | note
---|---|---|---|---
REQ-701 | MET | CLAUDE.md (repo root); app/docs/requirements/ledger.md | app/backend/test/repoLedger.test.js | repo carries the ledger and the process file
REQ-702 | OUT (process) | none in repo | none | the heartbeat script and reply format live in the coordinator's tooling, not in this repo; coordinator to close
REQ-750 | OUT (process) | none in repo | none | same as REQ-702 (clock-time ETAs); coordinator behaviour
REQ-751 | MET | app/frontend/src/lib/docgen/docModel.js:69, docxDoc.js:210 | app/agent/tests/test_req751_data_journey.py (3 tests); app/frontend/test/c27xDocx.test.mjs T-751-01 | exec PPTX has no journey (test_exec_pptx_has_no_data_journey)
REQ-752-c27 | MET | app/frontend (StatBox score box in Implement header) | app/frontend/test/ui/req545HeaderActions.ui.test.mjs | the T-UX-19 text is in the coordinator catalog, not in the repo; coordinator to correct it
REQ-753 | MET | app/inspire_lib.py:50889 | app/agent/tests/test_req753_754_deep_value.py::test_unknown_kind_gets_formula | 
REQ-754-c27 | MET | inspire_lib.py:50889; app/frontend/src/components/ValueBox.jsx:160 | test_req753_754_deep_value.py::test_shortlist_leaves_discovery_with_deep_value; app/frontend/test/ui/r8DeepValuePanel.ui.test.mjs | panel shows it without Calculate
REQ-755-c27 | NEEDS-LIVE | n/a | fixture tests only | one live run of discover agent + App: Results/Monitor must show provisional cards, skipped steps and pending artifacts from the same run's __inspire_candidates
REQ-757-c27 | OUT (not in repo) | none | none | the logfood tracking dashboard is not in this repo; needs the dashboard owner
REQ-759 | OUT (process) | none | none | auditor/rc-walk process, coordinator side
REQ-760-c27 | OUT (process) | none | none | hand-over table is a coordinator step
REQ-761-c27 | OUT (infra) | .github/workflows/ci.yml has no classic-cluster step | none | needs Databricks (workers must not touch it); coordinator
REQ-762 | MET (priority statement) | StartWizard.jsx:323 | backend/test/c32Stab1.test.js, c32Stab2.test.js, c33Fail1ReviewLaunch.test.js; agent/tests/unit/c33_match_stage_test.py | the live Match route walk is still owed: NEEDS-LIVE (wizard Match Use Cases, T-WIZ-10..14)
REQ-766 | PARTIAL / NEEDS-LIVE | inspire_lib.py:63286, :63356; frontend/src/components/match/MatchMonitorBoxes.jsx, MatchResultsPanel.jsx | agent/tests/test_req766_match_stages.py (3); backend/test/r8MatchExtract.test.js; frontend/test/c38d02MatchBox.test.mjs | table-name pass, narrowing, 0-10 score, tiles all exist. One-by-One mode (App Focus.jsx, test agent/app_shell/web/test/focusJourney.test.mjs) was reported broken: only a live walk of the built App proves it
REQ-768 | MET | backend/lib/valueCasePlan.js (ASSUMED marker; asks follow the model's data-based answer) | backend/test/valueCasePlan.test.js 3 x REQ-768 tests | the DEFAULTS table (valueCasePlan.js:21-25) still holds flat amounts, but every one is shown as "assumed: please confirm", never as data
REQ-769 | MET | frontend/src/lib/valueBulk.js:35, valueBulkRun.jsx:82 | frontend/test/valueBulk.test.mjs "REQ-769" | 
REQ-770 | MET | components/UseCaseNameEditor.jsx:42 | frontend/test/ui/c33ValueEditPanel.ui.test.mjs "REQ-770" | 
REQ-771 | MET | components/ValueEditPanel.jsx:11; backend/implementRoutes.js:3302 | c33ValueEditPanel.ui.test.mjs (Keep / manual / Recalculate) | 
REQ-772 | SUPERSEDED by REQ-773 and REQ-776 | | | wireframe v1, formula bar moved to the top
REQ-773 | MET | components/valueWizard/FormulaBar.jsx:6 | c33Wz2FormulaBar.ui.test.mjs WZ2-A..H | 
REQ-774 | MET | backend/macroRoutes.js:54-81; lib/macroSources.js marketplaceAsk/marketplaceReadSql; lib/marketplaceListings.js; components/value/StepMacro.jsx | backend/test/c33Wz4Marketplace.test.js; frontend/test/ui/c33Wz4PublicData.ui.test.mjs | macroSources.js:29 "not set up yet" is only the generic series path; the marketplace path is separate
REQ-775 | OUT (process) | | | prompt-breakdown enforcement is a coordinator/skill rule
REQ-776 | MET | FormulaBar.jsx (Edit lands on the step) | c33Wz7WizardSteps.ui.test.mjs; c33Wz2FormulaBar.ui.test.mjs WZ2-B | 
REQ-777 | MET | ValueEditPanel.jsx | c33Wz5ValueAdjust.ui.test.mjs | 
REQ-778 | OUT (process) | | | skill amr-prompt-understanding is outside this repo
REQ-779 | MET | ValueBox.jsx | frontend/test/ui/valueCardBoxes.ui.test.mjs (REQ-779 test, line 259) | 
REQ-780 | MET | no ROI box in app | req611S6.ui.test.mjs; c24RoiTune.ui.test.mjs; req608S6.ui.test.mjs; c33Wz2FormulaBar.ui.test.mjs | REQ-552 and REQ-611 ROI boxes SUPERSEDED per ledger note
REQ-781 | MET (moved by REQ-789) | components/CurrencySelect.jsx:4 | c36CurrencyPick.ui.test.mjs; c33ValueEditPanel.ui.test.mjs; valueWizard.ui.test.mjs:212 | picker now on wizard step 1, label elsewhere
REQ-787b | MET | no discover_time_budget_minutes in any src file (rg) | agent/tests/unit/w35_no_discover_budget_test.py | only the test and the ledger name it
REQ-793 | PARTIAL / NEEDS-LIVE | Classify and Links steps | backend/test/c36Links2.test.js (5,047 tables); c35Classify.test.js; frontend/test/c36Links2.test.mjs | synthetic thousand-table tests exist; the requirement is that the walks themselves use a thousands-of-tables workspace: a walk-plan change, not code
REQ-794 | OUT (process) | | | "attack the whole ledger" is this swarm
REQ-795 | MET | backend/lib/accessRequest.js:282; implementRoutes.js:2664; frontend/src/lib/accessRequest.js:11 | backend/test/accessRequest.test.js; app_shell/web/test/permissionDialog.test.mjs:102 | 
REQ-796 | MET | same | permissionDialog.test.mjs:119; c38GridTryAgain.ui.test.mjs | 
REQ-797 | MET | frontend/src/components/RequestSteps.jsx:1 | permissionDialog.test.mjs:144 | 
REQ-798 | MET | backend/lib/accessRequest.js:189; frontend/src/lib/accessRequestText.js:29 (joins with ? or &) | accessRequest.test.js:210; frontend/test/accessRequest.test.mjs:87 | 
REQ-799 | MET | components/startWizard/CatalogGrid.jsx:93 | c38GridTryAgain.ui.test.mjs:26, :38 | 
REQ-800 | NOT MET / NEEDS-LIVE | none (no lifecycle lane in repo) | none | install, run, uninstall-leaves-nothing, vibe needs a workspace; cannot be proved or built offline

## Counts
MET 25 (701, 751, 752, 753, 754, 762*, 768, 769, 770, 771, 773, 774, 776, 777, 779, 780, 781, 787b, 795, 796, 797, 798, 799, plus 762 and 768 notes) ; PARTIAL/NEEDS-LIVE 2 (766, 793) ; NEEDS-LIVE 1 (755) ; NOT MET 1 (800) ; SUPERSEDED 1 (772) ; OUT 9 (702, 750, 757, 759, 760, 761, 775, 778, 794).
(*762 MET for the code, live Match walk still owed.)

## Built
None. Every row that is not MET is either a process/infra row outside this repo (OUT) or needs a live workspace (NEEDS-LIVE, REQ-800). I found no code-fixable PARTIAL or NOT MET row, so I made no source change and no commit other than this audit. This is a static audit: no test was run.
