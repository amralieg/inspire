# rc.11 (release B) lane plan

Read-only planning. No code edited, no commits, no tests run.
Code read on `origin/dev` = 15352cfd3 (`git grep origin/dev`, `git show origin/dev:<path>`).

## 1. Scope rule applied

Included: every ledger row whose state starts with BUILDING or OPEN, minus the exclusions named in the brief.

| Group | REQs | Why |
|---|---|---|
| Lane input (BUILDING/OPEN) | 001, 002, 004, 021, 022, 076, 077, 078, 089, 090, 091, 092, 093, 094, 095, 096, 099, 100, 102, 103, 104, 105, 109, 110, 111, 116, 118, 120, 123 | 29 REQs, in 6 lanes |
| Gate, not a lane | 108 | Demo happy-path E2E. Acceptance for all lanes, not code |
| Excluded: release A | 023, 098, 132, 133 | Owned by rc.10 |
| Excluded: already on branches for rc.11 | 128, 129, 131 | Owned by rc13 branches |
| Excluded: shipped or superseded | 119, 121, 122, 124, 125, 126, 127 (cancelled) | Data Filters and PDF work |
| Excluded: process | 031, 034, 035, 074, 087, 088, 106, 114, 115, 130, 134 | Not code |
| Excluded: test-only | 070 | Its named reds are test failures. See section 5 |
| Excluded: state not BUILDING/OPEN | 101 (DEV), 067 (VERIFY), 007/032/071/073/112/113 (BLOCKED), 036/060b (OUT) | Listed in section 4 or 6 |
| Excluded: process, state OPEN | 072 | Live walk of every App mode. Walk owner, not a lane |

Note: REQ-101 is DEV, not BUILDING. It is in the walk checklist (section 4).

## 2. Per-REQ triage (grep-verified on origin/dev)

Grade: (a) under 1 h, (b) 1-3 h, (c) large or unclear. Unclear means a decision from Amr is needed (section 7).

### Lane L1 wizard-flow (fb-wizard)

| REQ | Grade | Code area on dev | Notes |
|---|---|---|---|
| 001 | c | `app/frontend/src/pages/ImplementWizard.jsx` (3413 lines), `app/frontend/src/lib/implementWizard.js` (3164 lines), step list at `implementWizard.js:43` (`MEASURE_STEP`), `:101` | rc.8 walk FAIL: Measure step still shows six decisions on one page. Needs a step redesign. See Q9 |
| 002 | b | `implementWizard.js:101` step array, `ImplementWizard.jsx` | Merge Data and Results, merge Where it lives, App look, Who uses the App. Step order is the acceptance |
| 089 | b | `ImplementWizard.jsx:1923` ("Money at stake" panel), `:2728` ("Measure impact" fieldset) | Radios on one line, inputs hidden. Also move "Measure impact" out of Run step |
| 090 | a | `ImplementWizard.jsx:1630-1669` ("Keep it fresh" block), `implementWizard.js:2536` (`FRESH_LABEL`) | Move the block into Data & Results (`DATA_STEP`) |
| 100 | b | `implementWizard.js:101` (`DATA_STEP`), `ImplementWizard.jsx` | Data step shows no column/row filters. Likely overlaps Data Filters (REQ-119/122/125, DEV). Verify before coding. See Q1 |

Lane L1 files: `app/frontend/src/pages/ImplementWizard.jsx`, `app/frontend/src/lib/implementWizard.js`, `app/frontend/src/components/WizardStickParts.jsx`.
Expected size: medium-large, about 1-2 days for one builder. This lane owns the step list. L2 must not change it.
Tests (targeted): `app/frontend/test/ui/wizardOneDecision.ui.test.mjs`, `wizardOneOpenDecision.ui.test.mjs`, `wizardRestructure.ui.test.mjs`, `wizardWhereLives.ui.test.mjs`, `wizardReviewVibes.ui.test.mjs`, `wizardJourney.ui.test.mjs`; `app/backend/test/implementWizard.test.js`.

### Lane L2 measure-currency (fix-measure)

| REQ | Grade | Code area on dev | Notes |
|---|---|---|---|
| 004 | c | `implementWizard.js:43` (`MEASURE_STEP`, panels `['stake']`), `ImplementWizard.jsx:440` (`MONEY_PART_LABEL`), `:1923` | rc.8: Closed periods and Statuses text inputs render as blank. Root cause not yet known: could be a render or CSS bug, not a logic bug. Investigate first |
| 102 | c | `app/agent/agent/app_shell/web/src/moneyRule.js`, `MoneyRule.jsx`, `MoneyRuleFields.jsx`, `money.js`; `app/backend/lib` money rule (`moneyRule.test.js` exists) | New model: fixed amount, equation over columns, data column, vibe sentence. Large. See Q13 |
| 103 | c | rates source: `app/installer/inspire_setup.py:172` (`FX_RATE_SOURCE = https://api.frankfurter.dev/v1/latest`). No rates table on dev (grep `rates table` empty) | Needs a new table or setting, saved averages, offline path, and a single display currency. Supersedes REQ-067. See Q2 |
| 116 | b | notebook `_inspire_value_measured` (about line 20010 per ledger), `app/agent/agent/dbx_inspire_ai_agent.ipynb` | Add reporting-currency fallback. The workaround (write "Amounts are in <ISO>") already exists |

Lane L2 files: `implementWizard.js`, `ImplementWizard.jsx` (money panel only), `app_shell/web/src/money*.js|jsx`, the notebook money section.
Expected size: large, 1-2 days. Conflicts with L1 on `implementWizard.js` and `ImplementWizard.jsx`. Sequence L1's step-list edits first, or give both to one builder.
Tests: `app/frontend/test/ui/measureRule.ui.test.mjs`, `measureParts.test.mjs`, `measureImpactSteps.test.mjs`, `wizardMeasureOff.ui.test.mjs`, `wizardMeasureParts.ui.test.mjs`, `implementMoney.ui.test.mjs`; `app/backend/test/moneyRule.test.js`, `moneyMeasure.test.js`, `implementMoney.test.js`, `implementMoneySpec.test.js`; `app/agent/agent/app_shell/web/test/money-rule.test.mjs`, `money-rule-parity.test.mjs`, `moneyRule.ui.test.mjs`, `kpi-currency.test.mjs`.

### Lane L3 start-and-build-next (fix-start, fix-buildnext, fix-buildpanel)

| REQ | Grade | Code area on dev | Notes |
|---|---|---|---|
| 093 | a | `app/frontend/src/pages/ChoosePage.jsx` (Start page), page container width | Massive side margins at 1440 and 1280 |
| 094 | a | `ChoosePage.jsx:103` (`StartChoice choice="no-data"`, title "No data yet") | Add See Demo beside it |
| 095 | b | `app/frontend/src/components/PortfolioCards.jsx:51` ("Across all runs in this Inspire Database") | Value banner first, stats collapsible |
| 096 | b | run card component on Start (not yet located) | Show value at stake or "Not calculated" |
| 078 | b | `PortfolioCards.jsx`, `app/agent/agent/app_shell/web/src/valueStrip.js`, `ValueStrip.jsx`; `BuildNext.jsx` | Value shown prominently, plus a "build next" path with estimate |
| 104 | b | `app/frontend/src/components/BuildNext.jsx:178` ("Build Now"), `:182` ("Build custom") | Code already exists on dev. Verify live before coding. Used from `ImplementPage.jsx:520` and `ResultsPage.jsx:1120`. See Q4 |
| 105 | a | `BuildNext.jsx` used by `ImplementPage.jsx:71` and `ResultsPage.jsx:137`. No import in `LandingPage.jsx` | Likely already removed from Start. Verify the Start page has no Build next section |
| 091 | b | `app/frontend/src/components/BuildUi.jsx` (not read in full) | Side-panel filter for Apps, Dashboards, Genie, Alerts. Confirm the file before sizing |

Lane L3 files: `ChoosePage.jsx`, `PortfolioCards.jsx`, `BuildNext.jsx`, `BuildUi.jsx`, `ResultsPage.jsx` (only the BuildNextPanel call site), `ImplementPage.jsx` (only the BuildNextStep call site).
Expected size: medium, about 1 day.
Tests: `app/frontend/test/ui/buildNext.ui.test.mjs`, `implementBuildDetails.ui.test.mjs`, `implementBuildStops.test.js` (backend); `app/backend/test/buildNext.test.js`, `implementBuildPage.test.js`; `app/agent/agent/app_shell/web/test/valueStrip.test.mjs`.

### Lane L4 documents (fix-docs)

| REQ | Grade | Code area on dev | Notes |
|---|---|---|---|
| 097 | b | `app/frontend/src/lib/documentActions.js` (40 lines; labels at lines 4-6), `app/frontend/src/components/DocumentActions.jsx` | grep for "artifacts folder" on dev returns nothing. Verify whether the disabled-state text is gone before fixing |
| 077 | c | `DocumentActions.jsx`, `app/backend/lib` document job (`documentJob.test.js`, `documentJobRoute.test.js` exist), notebook doc stage | Conflicts with REQ-121 (PDF ticked by default on Discover, DEV). See Q3 |
| 076 | c | Excel writer in the notebook (strategy levels as columns). rc.8 walk: no .xlsx produced | Needs the Excel writer to emit one column per strategy level. Root cause not yet traced |

Lane L4 files: `documentActions.js`, `DocumentActions.jsx`, backend document-job route, notebook document writers.
Expected size: large, 1-2 days.
Tests: `app/frontend/test/ui/documentActions.ui.test.mjs`, `launchPdfDefault.ui.test.mjs`, `launchNoDocuments.ui.test.mjs`, `launchStrategy.ui.test.mjs`; `app/backend/test/documentActions.test.js`, `documentJob.test.js`, `documentJobRoute.test.js`, `strategyPdf.test.js`.

### Lane L5 samples-scope-readiness (fix-scope, samples)

| REQ | Grade | Code area on dev | Notes |
|---|---|---|---|
| 109 | b | `app/frontend/src/pages/LaunchPage.jsx:64,255` (`applySampleCopies`, `samplesCopying`), `app/frontend/src/lib/samplesCopy.js`, `app/frontend/src/components/SamplesCopyOffer.jsx` | Copy offer appears only after the run. Move it to before Start |
| 123 | b | `app/backend/lib/inspireImplement.js:2574` (`IMPLEMENT_TABLE_GONE_RE`), copy route in backend, `samplesCopy.js` | "already exists" and "schema does not exist" both fail the copy. Make it idempotent and create the schema when allowed. See Q11 |
| 021 | c | Data Filters code on dev (REQ-119/122/124/125, DEV). `ImplementWizard.jsx` First run step | Likely superseded. See Q1 |
| 022 | c | `inspireImplement.js` MVP SQL generation (scope predicate and column list). REQ-124 (DEV) covers "build carries scope" | Verify on dev that generated SQL has WHERE and column list before coding. See Q1 |
| 118 | c | readiness gate: Genie readiness messages (grep "Readiness failed" returns nothing in app code; it is a notebook/agent string) | Decision needed: check measure rows at Discover, or offer nearest measurable variant. See Q7 |
| 120 | c | MVP build timing (run 946663195384337, about 110 min). No root cause known | Needs investigation from App steps endpoint. Not a 1-3 h task until the slow step is found |

Lane L5 files: `LaunchPage.jsx`, `samplesCopy.js`, `SamplesCopyOffer.jsx`, `inspireImplement.js`, notebook readiness section.
Expected size: large, 2 days.
Tests: `app/frontend/test/ui/launchSamplesCopy.ui.test.mjs`, `launchScope.ui.test.mjs`, `launchTableScope.ui.test.mjs`, `scopeWalk.ui.test.mjs`; `app/backend/test/samplesCopy.test.js`, `implementFirstRunScope.test.js`, `implementScopeBuild.test.js`, `implementScopeRows.test.js`, `tableScope.test.js`, `runScope.test.js`, `inspireImplement.test.js`.

### Lane L6 generated-app-shell (fix-shell, fix-appgenie, fix-saving)

| REQ | Grade | Code area on dev | Notes |
|---|---|---|---|
| 110 | a | `app/agent/agent/app_shell/web/src/Layouts.jsx`, `App.jsx`, `Settings.jsx`, `Feedback.jsx`. Nav strings in `kinds.json` | Move Feedback and Reported issues from the left nav into Settings |
| 111 | b | `App.jsx` header; `app_shell/web/src/styles/shell.css` | Brand left, use-case title centred, Ask Genie right, one line at 1280 and 1440 |
| 092 | a | `app_shell/web/src/App.jsx:166-167` (`genieOpen` defaults to `!genieClosedThisSession()`) | Code already defaults open unless the user closed it this session. Verify live before coding. See Q5 |
| 099 | a | `app_shell/web/src/saving.jsx` (59 lines), Save buttons | Spinner or busy state until done |

Lane L6 files: everything under `app/agent/agent/app_shell/web/src/` for the shell, then rebuild `app_shell.b64` (`embed.py`). `freshDist.test.mjs` fails if the bundle is stale.
Expected size: medium, about 1 day.
Tests: `app/agent/agent/app_shell/web/test/shell.test.mjs`, `feedbackScreen.test.mjs`, `headerSimple.test.mjs`, `headerTitle.test.mjs`, `saveHints.test.mjs`, `busy.test.mjs`, `settingsNav.test.mjs`, `freshDist.test.mjs`, `bundleMargin.test.mjs`; `app/backend/test/appFeedback.test.js`.

### Lane sizing summary

| Lane | REQs | Size | Overlap risk |
|---|---|---|---|
| L1 wizard-flow | 001, 002, 089, 090, 100 | medium-large | Owns step list in `implementWizard.js` |
| L2 measure-currency | 004, 102, 103, 116 | large | Shares `implementWizard.js` and `ImplementWizard.jsx` with L1 |
| L3 start-and-build-next | 078, 091, 093, 094, 095, 096, 104, 105 | medium | Low. `BuildNext.jsx` and `ChoosePage.jsx` only |
| L4 documents | 076, 077, 097 | large | Low. Conflicts in intent with REQ-121 (DEV) |
| L5 samples-scope-readiness | 021, 022, 109, 118, 120, 123 | large | Shares `ImplementWizard.jsx:280` import with L1 |
| L6 generated-app-shell | 092, 099, 110, 111 | medium | Low. Owns `app_shell` and `app_shell.b64` |

Six lanes. Two are unclear (L4 and L5) and need answers before dispatch.

## 3. Customer-visible priority order

1. L1 wizard-flow (REQ-001, 002, 089, 090). Rc.8 walk FAIL on the first page and the Measure page.
2. L2 measure-currency (REQ-004, 102, 103). Money-at-stake output is wrong or hidden.
3. L5 samples and scope (REQ-109, 123). Blocks a first run on samples.
4. L6 generated App shell (REQ-110, 111). Visible on every generated App.
5. L3 start page and Build next (REQ-093, 094, 095, 096, 078).
6. L4 documents (REQ-076, 077, 097). Strategy and Excel outputs.
7. L5 readiness and timing (REQ-118, 120).
8. Notebook currency fallback (REQ-116), inside L2.

## 4. DEV-state walk checklist (one pass on an installed App)

Each row is on dev and waits for a live walk. Ledger evidence in brackets where a walk ran earlier.

### Build wizard (Launch and Build pages)
- 003 Review & build: vibes box above the fold, options scroll [rc.8 PASS]
- 009 Deliver and Where-it-lives split [rc.8 PASS, but state is DEV]
- 063 App title equals use-case name on Build page (needs MVP-D)
- 101 Build self-heal: failing build retries, Build page shows reason and options (walk on rc.9 needed)
- 124 Build on scoped use case starts, job carries scope; out-of-pick scope refused [rc13 branch]
- 126 Data Filter Label step appears in Run steps with FIRED counts [rc13 branch]
- 122, 125 Data Filters: part 1 tree, part 2 grid, Row filters and Row Groups [rc13 branches]
- 037, 038, 041, 042, 082 Access: preflight refusal, samples copy sentence, refusal card, Check again, one access action

### Access and Waiting page
- 039 App SP grants at deploy: redeploy gives no 502
- 040 "waiting for access" page
- 041 Refusal card wording (GRANT and PERMISSION_DENIED under Details)
- 042 Check again clears the refusal

### Work page
- 005 Merge groups keeps row actions
- 008 Row and bulk actions (Clear my queue, Mark all as done)
- 058 Overdue sorted due-first
- 062 Rebuild keeps decision list (N04-U05 has rows and actions)
- 064 Same-label filters share state (top bar and Work column)
- 069 Cursor-port items: Work tabs, filter choices, Fix this links
- 057 Closed records show only Reopen

### Top bar, nav and App-wide
- 011 Use cases dropdown lists and switches
- 012 Top filter grouping matches wizard choice
- 014 Tour covers every box in business words
- 049 Impact, Feedback and Reported issues in nav; "Report an issue" submits
- 054 Disabled Save buttons say what is missing
- 059 No internal jargon in generated pages
- 065 Use-case dropdown shows sibling Apps
- 066 Main JS bundle under 1,300,000 bytes with margin (release gate, test-only)

### Genie panel (Ask Genie)
- 028 Short answers, tables as tables
- 029 "fix this" shows buttons, click saves with confirm
- 030 Next-step chips change the page
- 043 Ask Genie builds and answers 3 questions
- 044 Genie-off text has no UUID or Python path
- 053 Table headers in plain words

### Settings
- 013 Settings > Measurement shows measure, target and calculation
- 061 Save KPI target (no 502)
- 068 Measurement text has no snake_case ids

### Review, Start and value pages
- 024 Card shows value at stake and saved
- 025 Review header totals across MVPs
- 067 Currency: every chart and KPI keeps currencies apart; Genie total equals KPI total (VERIFY, superseded by REQ-103)

### Generated App (MVP) pages
- 017 Header has one title, one question, one meta line
- 019 Use-case card links (Open App, Open Dashboard) each open
- 048 Scheduled refresh finishes under budget
- 051 Duplicate-accounts page shows Merge and Keep separate
- 052 Merge, unmerge, group actions on entity matching
- 086 Plan page shows one to-do count
- 080 10M-record App pages open within budget (REQ-080, scale)
- 081 Plan page shows plan vs actuals and forecast review
- 083 Feedback works for a non-owner; offline installer page names RAW import
- 085 My work in nyctaxi and tpcds demos: no 404

### Vibes
- 045 "Add a column" vibe adds the column
- 046 Build with one unmet ask publishes and lists it
- 047 "Remove the section" vibe (listed under generated App above)

### Process and tags (checked by logfood, not a page)
- 079 Job and App tags carry Inspire tags; logfood query returns counts and DBUs per account
- 108 happy-path gate: Discover, top use case built, MVP loads with data, Genie answers, every job and App tagged

## 5. Test gates outside the lanes

- REQ-070 (dev CI green): excluded as test-only, but it blocks the rc.11 cut. Named reds: 7 backend reds, v120 guard, monitorSession:291, ops Runs tab, v143/v151 wording, askgenie timeout, wizardDraft, showcaseBundles. Dev CI run 43058525625 failed on 6574868e per ledger.
- REQ-066 bundle margin: `app/agent/agent/app_shell/web/test/bundleMargin.test.mjs` and `app/frontend/test/ui/mainBundle.ui.test.mjs`. Rebuild before the test.

## 6. Blocked, out of scope, or not in lanes (for awareness)

| REQ | State | Reason |
|---|---|---|
| 007 | BLOCKED | Amr's call: mark rc.4 latest or keep v1.4.0 |
| 032 | BLOCKED | Mac load (coordinator) |
| 071 | BLOCKED | CI leak secret needs repo admin |
| 073 | BLOCKED | Clean up of old MVP Apps and jobs. 15 fe-aws objects need a fe-aws admin |
| 112 | BLOCKED | logfood at its 1000-App limit |
| 113 | BLOCKED | Built on rc12/fix-schema-mode, not on dev. logfood install blocked |
| 036, 060b | OUT | Amr said ignore |
| 067 | VERIFY | Superseded by REQ-103. Keep in walk list until 103 lands |

## 7. Questions for Amr

1. **REQ-021, REQ-022 vs Data Filters (REQ-119/122/124/125, DEV).** Close 021 and 022 as superseded, or keep them open for a separate scope step on the wizard?
2. **REQ-103 currency.** (a) Store historical averages in an Inspire table, refreshed when online? (b) Which currency is the default? (c) Is a fixed rate per run acceptable, or must the rates table be editable?
3. **REQ-077 vs REQ-121.** REQ-121 (DONE on dev) makes the strategy PDF ticked by default on every Discover. REQ-077 asks to move documents out of every run. Which wins for rc.11: default PDF on Discover, or on-demand only? I recommend: keep PDF default (REQ-121), and move Excel and catalog to on-demand. Measure the run-time saving before deciding more.
4. **REQ-104 and 105 Build next.** The code already has Build Now and Build custom in `BuildNext.jsx`, shown on the Build page only. Confirm this is the target placement.
5. **REQ-092.** The Genie panel already opens by default unless closed in the same session. Is "remembered closed for the session" acceptable?
6. **REQ-004 and REQ-089.** Measure step: which of the 9 steps are kept? Proposed: What to deliver, Data and results (with Keep it fresh), First run, Measure (money rule only), Where it lives (with App look and Who uses the App), Run it, Review and build. Confirm before L1 starts.
7. **REQ-118 readiness.** When a measure matches 0 rows: (a) check at Discover and drop the use case, or (b) offer the nearest measurable variant? Recommend (b) with a plain message.
8. **REQ-120 build time.** No root cause yet. Accept a time budget as acceptance (for example, under 35 min), or require the root cause first?
9. **REQ-001 target layout.** One decision per step. Is a per-step single radio group plus one text box acceptable, or do you want the rc.8 six-decision Measure page replaced by a wizard inside the wizard?
10. **REQ-102 Measure methods.** Four methods (fixed amount, equation over columns, one data column, vibe sentence). Is the vibe sentence needed for rc.11, or can it wait?
11. **REQ-123 target schema missing.** Create the schema when the person can, else show a plain message? Confirm.
12. **REQ-076 Excel.** Should a missing Excel be a blocker for the strategy PDF, or a separate on-demand button only?

## 8. Recommended dispatch order

1. L1 and L6 first (different files, customer-visible). Start both.
2. L3 and L5 next (disjoint from L1 except one import line).
3. L2 after L1's step-list changes merge.
4. L4 after answers to Q3 and Q12.
5. Every builder runs at most 3 targeted test files locally (CLAUDE.md §20). Full suites go to GitHub CI only when Amr allows it. Local CI through the slot scripts otherwise.

## 8. Coordinator defaults for the section 7 questions (2026-11-12 20:25 UTC; Amr may override, builders follow these until then)

1. REQ-021/022: verify on dev that Data Filters (119/122/124/125) satisfy them (scope applied in Discover, First run sizing and the build reads only selected columns and rows). If yes, close them with evidence; if a gap remains, fix it in L5.
2. REQ-103: one reporting currency per run, picked by the person in the Measure step; default = the currency the data uses most, else USD. Rates: a small editable table in the Inspire database (`_inspire.currency_rates`), filled at install from the existing FX_RATE_SOURCE with saved averages; the person can edit a rate in the UI.
3. REQ-077 vs REQ-121 (UPDATED 20:31, Amr: "Excel and PDF must generate"): the strategy PDF AND the Excel are both generated by default in every Discover run (REQ-135, shipping in rc.10). On-demand buttons remain only to regenerate a document later; they never re-run the use-case stage.
4. REQ-104/105: Build next lives on the Build page only; the Start page has none.
5. REQ-092: the Genie panel opens at App launch; once the person closes it, it stays closed for that session.
6. REQ-004/089 and REQ-001/002/090: one decision per step, in this order: What to deliver, Data and results (with Keep it fresh), First run, Measure (money rule only), Where it lives (App look + Who uses the App), Run it, Review and build.
7. REQ-118: at Discover, check each use case's key measure has rows; if 0, offer the nearest measurable variant (same intent, a measure that has rows); drop it with a reason only if none exists.
8. REQ-120: find the root cause of the slow build steps first (the Genie build step ran 45-75 min); target under 35 min end to end; report the slow step with timings.
9. REQ-001: one decision per step (no wizard inside a step).
10. REQ-102: include a "How we measure value" free-text field in the Measure step that feeds the money rule; the equation model (fixed amount, equation over columns) is the structured part.
11. REQ-123: Copy into reuses an existing identical copy (or refreshes it); creates the target schema when the person can; else a plain message plus the exact GRANT/CREATE statement to copy.
12. REQ-076: the Excel is generated by default with every run (REQ-135); it has a column for every strategy level; a failed Excel never blocks the PDF.

Merge order into rc.11: lanes land on their own branches; Lane L integrates after rc.10 is on dev, rebasing each lane onto the new dev.
