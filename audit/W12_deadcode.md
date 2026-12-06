# W12 zero-caller report

Base `0f56927b`. Read-only audit; nothing deleted. Method: token scan of every export in `app/frontend/src`, `app/backend`, `app/shared` (excluding tests and `node_modules`), counting references in other src files and in-file uses; then an unused-import pass and an orphan-module pass. Static, so dynamic access (`obj[name]`, string lookups) is not seen; vite alias use was checked by hand.

## A. Imported but never rendered/used (import without use)

| Where | Name | Defined | References | Risk if removed |
|---|---|---|---|---|
| pages/ResultsPage.jsx:43 | PriorityHeatmap | components/PriorityHeatmap.jsx:41 | import in ResultsPage only, never rendered | delete file + import; none at runtime |
| pages/ResultsPage.jsx:41 | DomainSunburst (default) | components/DomainSunburst.jsx:15 | unused import; only `DOMAIN_COLORS` is imported elsewhere (SessionSparkline) | keep file for DOMAIN_COLORS; drop default export + import |
| pages/ResultsPage.jsx:39 | GlassCard | components/GlassCard.jsx:3 | unused import in ResultsPage; still used by StatBox | drop the import only |
| pages/ResultsPage.jsx:47,54,103 | DataAccessBadge, InsightsGrid, RunValuePanel, FilePreview | ResultsInsights.jsx, ValueTotalsPanel.jsx, FilePreview.jsx | unused imports in ResultsPage; each is used by ResultsBusiness / DocViewer | drop the imports only |
| pages/ChoosePage.jsx:9 | MagneticButton | components/MagneticButton.jsx:3 | unused import in ChoosePage; no other importer (src zero callers) | delete file + import; also unused lucide `Target`, `Sparkles` at ChoosePage:2 |
| components/ImplementControlTower.jsx:6 | BodyPortal | components/BodyPortal.jsx | unused import here; used by other modals | drop the import |
| components/AppReadAccess.jsx:2 | TechnicalDetails | components/TechnicalDetails.jsx | unused import here; used elsewhere | drop the import |
| lib/implementControl.js:11 | rephrasableAsks | lib/mvpProgress.js:729 | unused import here; used by VibeChecklist | drop the import |
| components/VibeChecklist.jsx:1,5 | AlertTriangle, PenLine, RotateCcw, Upload, heldNoReasonText | lucide-react / lib/implementWizard.js:2878 | unused imports; `heldNoReasonText` then has no src caller at all | drop imports; `heldNoReasonText` becomes a zero-caller export (check tests) |
| lib/docgen/agentPptx.js:11 | DOC_QUALITY_ORDER, DOC_VALUE_LEFT | lib/docgen/agentModel.js:267,274 | unused imports; both used by agentPdf / agentModel | drop imports |
| lib/docgen/designs/infog/useCase.js:5; styles/{a_original,b_editorial,d_consulting}.js; components/{UseCaseAssets,HeroScene3D,SettingsPanel}.jsx | esc, FONT, textW, iconName, METRIC_HEX, React, useMemo, FolderOpen | various | unused imports only | lint-level cleanup, no behaviour change |

## B. Exports with zero src callers

`tests only` = referenced by a file under `app/*/test` but by no src file. Default-exported components are listed under their file.

| file:line | export | referenced by | risk if removed |
|---|---|---|---|
| frontend/src/pages/ConfigPage.jsx:26 | `ConfigPage` | tests only: HarnessApp.jsx, c51AgentPublish.test.js, notebookContract.test.js | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/lib/moneyDefaults.js:54 | `windowLabelOf` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/useCaseSettings.js:13 | `SETTINGS_ASSUMPTIONS_LATER` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/useCaseSettings.js:16 | `SETTINGS_STEP_NOTE` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/useCaseSettings.js:18 | `SETTINGS_TECHNICAL_NOTE` | tests only: implementUseCaseSettings.ui.test.mjs | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/useCaseSettings.js:25 | `SETTINGS_NOTE_LABEL` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/useCaseSettings.js:26 | `SETTINGS_NOTE_PLACEHOLDER` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/useCaseSettings.js:161 | `assumptionSetting` | tests only: implementSettings.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/useCaseSettings.js:243 | `settingUnitLabel` | tests only: implementSettings.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/wizPlanClient.js:22 | `startPlan` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/useCaseFields.js:19 | `priorityRank` | tests only: useCaseFields.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/useCaseFields.js:121 | `findUcForNotebookFilename` | tests only: useCaseFields.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/runStepBar.js:13 | `stepBarStagesOf` | tests only: runStepBar.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/tabs.js:11 | `REMOVED_TAB_LABELS` | tests only: tabNames.test.js | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/implementControl.js:857 | `MVP_VIBES_ID` | tests only: implementVibeChecklist.test.js | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/mvpProgress.js:802 | `typingDone` | tests only: mvpProgress.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/mvpProgress.js:867 | `MVP_PHASE_WORDS` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/mvpProgress.js:872 | `MVP_WORKING_TEXTS` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/valueLabels.js:7 | `VALUE_DISCLAIMER_SHORT` | tests only: valueDisclaimer.ui.test.mjs | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/valueLabels.js:45 | `yearlyBasis` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/pickProblem.js:11 | `TYPE_CHECK_BUSY` | tests only: pickProblem.test.mjs | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/recommended.js:51 | `bestMode` | tests only: recommended.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/strategyDoc.js:12 | `strategyPagesSvg` | tests only: c24StrategyDoc.ui.test.mjs, c25AgentPdf.test.mjs, rc5_stratDoc.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/tableScope.js:186 | `isUnreadable` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/tableScope.js:210 | `filteredTablesOf` | tests only: rc13DataFilters.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/runPlanner.js:5 | `SOFT_RUN_TABLES` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/valueModel.js:28 | `extraStepsOf` | tests only: r594_valueModel.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/valueDrivers.js:16 | `valuesOfAnswers` | tests only: valueDrivers.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/valueDrivers.js:22 | `driverAnswersOf` | tests only: valueDrivers.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/startWizard.js:50 | `DATA_TEXT` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/startWizard.js:121 | `planRunName` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/startWizard.js:128 | `OPERATION_DISCOVER` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/startWizard.js:130 | `MATCH_PHASE_PARAM` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/startWizard.js:131 | `MATCH_PHASES` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/startWizard.js:133 | `MATCHED_CONFIDENCE_MIN` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/implementWizard.js:27 | `MVP_MODE_LABEL` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/implementWizard.js:28 | `NOTEBOOK_MODE_LABEL` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/implementWizard.js:36 | `WIZARD_LINE` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/implementWizard.js:84 | `IMPLEMENT_STEPS` | tests only: implementWizard.test.js | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/implementWizard.js:88 | `WIZARD_STEPS_MAX` | tests only: implementWizard.test.js, wizardFoldSteps.test.mjs, wizardJourney.ui.test.mjs | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/implementWizard.js:354 | `APP_OPTION_KEYS` | tests only: implementWizardApp.test.js | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/implementWizard.js:524 | `APP_GENIE_NOTE` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/implementWizard.js:525 | `GENIE_FOR_APP_NOTE` | tests only: appWithoutGenie.test.mjs | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/implementWizard.js:888 | `VALUE_LIMIT` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/implementWizard.js:991 | `setFilterValues` | tests only: implementWizard.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/implementWizard.js:2199 | `unavailableOutputs` | tests only: implementWizardApp.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/runPlanClient.js:26 | `sessionCache` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/artifactFiles.js:170 | `quickAccessFiles` | tests only: artifactFiles.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/valueStory.js:8 | `STORY_LABELS` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/valueStory.js:123 | `approvalHolds` | tests only: req507ValueStory.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/docgen/jspdfHtmlStub.js:3 | `jspdfHtmlStub` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/docgen/pptxDoc.js:12 | `buildPptx` | tests only: c23DocsContent.test.mjs, c24BInfog.test.mjs, c24DocWrap.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/docgen/storyParts.js:107 | `shortSentences` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/docgen/agentPptx.js:551 | `agentPptxSlides` | tests only: c25AgentPptx.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/docgen/panelFields.js:23 | `PANEL_TECHNICAL` | tests only: c25DocPanel.test.mjs | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ; a test imports it and would fail |
| frontend/src/lib/docgen/agentModel.js:265 | `DOC_TYPE_SCALE` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/docgen/agentModel.js:266 | `DOC_PDF_PX_PER_PT` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/docgen/docSvg.js:216 | `briefPagesSvg` | tests only: c23DocsContent.test.mjs, c24BDocs.ui.test.mjs, c24DocWrap.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/docgen/designs/core.js:31 | `moneyYear` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/docgen/designs/ucCharts.js:70 | `PORTFOLIO_TYPES` | none | unused constant (copy/limit); removal safe, check wording is not wanted for a pending REQ |
| frontend/src/lib/docgen/designs/infog/scenes.js:51 | `documentSheet` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/docgen/designs/infog/scenes.js:60 | `calendarSheet` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/docgen/designs/infog/process.js:84 | `isoStack` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/docgen/designs/infog/gallery.js:23 | `galleryFor` | tests only: c29Infog3.test.mjs, infogGallery.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/lib/docgen/designs/infog/pictogram.js:25 | `unitRow` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/docgen/designs/infog/common.js:16 | `titleBlock` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/lib/docgen/designs/infog/common.js:32 | `whoBlock` | tests only: c29Infog6List.test.mjs | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| frontend/src/components/TableBrowser.jsx:15 | `TableBrowser` | tests only: routeWalkCoverage.test.js | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/components/ValueDrivers.jsx:43 | `ValueDrivers` | none | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns |
| frontend/src/components/LanguageBrowser.jsx:18 | `LanguageBrowser` | none | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns |
| frontend/src/components/SettingsPanel.jsx:126 | `SettingsPanel` | tests only: HarnessApp.jsx, req646UcIcon.test.mjs, routeWalkCoverage.test.js | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/components/ValueSplit.jsx:9 | `ValueSplit` | none | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns |
| frontend/src/components/HeroScene3D.jsx:17 | `HeroScene3D` | none | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns |
| frontend/src/components/ScoreGauge.jsx:10 | `ScoreGauge` | none | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns |
| frontend/src/components/BuildNext.jsx:99 | `BuildNextPanel` | tests only: fx103BuildNextReviewed.ui.test.mjs, fx63cBuildNextHook.ui.test.mjs, fx63cBundle.mjs | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/components/RunStatus.jsx:44 | `RunStatus` | tests only: implementApp.js, implementRoutes.test.js, mvpProgress.test.js | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/components/ui/EmptyState.jsx:2 | `EmptyState` | tests only: req508L7Primitives.test.mjs | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/components/valueWizard/FormulaFooter.jsx:5 | `FormulaFooter` | tests only: r594_valueDialog.ui.test.mjs | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/components/valueWizard/Steps.jsx:17 | `StepData` | none | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns |
| frontend/src/components/startWizard/MatchReviewStep.jsx:10 | `MatchReviewStep` | tests only: HarnessApp.jsx | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/components/startWizard/WizardJoins.jsx:27 | `keptJoins` | none | unused helper; removal safe at runtime, break only a test that imports it |
| frontend/src/components/startWizard/FindDataStep.jsx:11 | `FindDataStep` | tests only: HarnessApp.jsx | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| frontend/src/components/startWizard/PlanStep.jsx:41 | `PlanStep` | tests only: HarnessApp.jsx | whole component/page unreachable; removal safe at runtime, but delete its test mentions and any CSS/i18n it alone owns; a test imports it and would fail |
| backend/server.js:4487 | `registeredRoutes` | tests only: d6RunPlans.test.js, routePolicyGuard.test.js, routeWalkCoverage.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| backend/lib/docFiles.js:44 | `normalisedDocPath` | none | unused helper; removal safe at runtime, break only a test that imports it |
| shared/useCaseId.mjs:13 | `buildUseCaseId` | tests only: req811Ucid.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |
| shared/useCaseId.mjs:19 | `parseUseCaseId` | tests only: c28Ids.test.js, req811Ucid.test.js | unused helper; removal safe at runtime, break only a test that imports it; a test imports it and would fail |

Special cases: `server.js:4487 registeredRoutes` and `docFiles.js normalisedDocPath` are test hooks (module.exports for tests): keep. `lib/docgen/jspdfHtmlStub.js` is a vite alias target (`frontend/vite.config.js:26`): NOT dead. `lib/runStepBar.js`, `lib/docgen/pptxDoc.js`, `lib/docgen/designs/infog/gallery.js` and components `ValueDrivers`, `LanguageBrowser`, `ValueSplit`, `HeroScene3D`, `ScoreGauge`, `valueWizard/FormulaFooter`, `startWizard/{MatchReviewStep,FindDataStep,PlanStep}`, `ui/EmptyState` are whole orphan modules (no importer anywhere, tests included unless noted). `pages/ConfigPage.jsx`, `TableBrowser`, `SettingsPanel`, `RunStatus` have no src importer (only tests name them).

## C. app/agent/agent/inspire_lib.py (top level; byte-identical copy `app/inspire_lib.py`)

Names defined once and never used in the lib, nor in any non-test file under `app/` (notebooks included). Python dynamic access (`globals()`, `getattr`, string registries) is not seen.

| line | kind | name | references | risk |
|---|---|---|---|---|
| 372 | const | `INLINE_PROMPT_NAMES` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 848 | FunctionDef | `get_model_endpoint_for_prompt` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 1614 | const | `VALIDATOR_REGISTRY` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 1700 | FunctionDef | `audit_prompts_for_data_access_leak` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 3413 | FunctionDef | `smoke_render_all_prompts` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 3645 | const | `ASSUMED_CONTEXT_RULE` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 3683 | const | `QUALITY_GATE_SCORING_BLOCK` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 3775 | const | `HONESTY_CHECK_CSV` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 3851 | const | `USE_CASE_NAME_RULES` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 4637 | FunctionDef | `load_and_format_prompt` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 4923 | FunctionDef | `retry_with_logging` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 16838 | const | `INSPIRE_VALUE_SPEC_SCHEMA` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 17119 | const | `INSPIRE_SELECTION_REASONS` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 17120 | const | `INSPIRE_SELECTION_SECTIONS` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 27937 | FunctionDef | `implement_vibes_judge_prompt` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 33969 | FunctionDef | `implement_scope_grant_statements` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |
| 36028 | const | `INSPIRE_COVERAGE_ITEM_TYPES` | tests only | removal breaks the tests that import it; verify no notebook cell uses it |

## Caveats
- Counts are token-based; a same-named symbol elsewhere hides a dead one (false negatives), dynamic lookups hide a live one (false positives). Verify before deleting.
- `frontend/test` and `backend/test` count as tests per the brief.
- Removal of anything in section B/C changes the notebook bundle / embed only for `inspire_lib.py`; coordinator regenerates at merge.
