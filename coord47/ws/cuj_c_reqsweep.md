# WS-CUJ-C REQ sweep (read-only, mechanical)

Inputs: `coord47/ws/cuj_c.md` CUJ catalog (24 rows); public ledger `app/docs/requirements/ledger.md` at base 10c97ed1 (lane/c47_integ31); UI grep in `~/c49/cuj_c/base` (10c97ed1); walk grep in `coord47/walk/cuj_c/cujc_*.mjs`.
Ledger status = the State cell as written (truncated at 70 chars). "text start" = first 15 words of the ledger Ask column. "irregular" = the row has a different column layout, so the state was found by token, not by position. UI = first grep hit for the goal's key component or string; `not found` where grep found nothing.

| CUJ | REQ id | in ledger (y/n) | ledger status | text start (15 words) | match | UI file:line | walk script |
|---|---|---|---|---|---|---|---|
| C01 | REQ-019 | y | DEV (dev 87546a08; was LOCAL (rc7/names 9cb06ac1)) | Use case card: Open MVP plus links to each built asset (Open App, Open Dashboard, | ok | app/frontend/src/components/UseCaseCard.jsx:30 | cujc_buildpage.mjs |
| C01 | REQ-026 | y | DONE (W7 rc.3 live: Start card 1 building, spinner, Go to Build; kw... | Start page run card looks good, shows MVPs running, spinner while building, button to Build | ok | app/frontend/src/components/UseCaseCard.jsx:30 | cujc_buildpage.mjs |
| C01 | REQ-091 | y | DEV (code + tests on origin/dev 1a6a6e12f per sizing_1313.md 12:55;... | Build page side panel: filter for Apps, Dashboards, Genie, Alerts; ticking one filters the list | FLAG - text is the Build-page side-panel asset filter (C12 goal), not card states | app/frontend/src/components/UseCaseCard.jsx:30 | cujc_buildpage.mjs |
| C01 | REQ-145 | y | LIVE-PASS | Walk finding from the same screenshot: the use case card buttons overlap ("Use case details", | ok | app/frontend/src/components/UseCaseCard.jsx:30 | cujc_buildpage.mjs |
| C02 | REQ-001 | y | LIVE-PASS f80540dd9 (FW2: Measure one open decision per screen) | Wizard: no jammed settings in one page, first page does not help (paraphrased), easy to | ok | app/frontend/src/pages/ImplementWizard.jsx:459 | none |
| C02 | REQ-003 | y | LIVE-PASS 1dc9051e1 (W2-B 21:02, segmentation walk rc7) final-build... | Last wizard page: vibes visible, chosen options scrollable | ok | app/frontend/src/pages/ImplementWizard.jsx:459 | none |
| C02 | REQ-009 | y | LIVE-PASS 1dc9051e1 (W2-B 21:02, segmentation walk rc7) final-build... | Wizard: split what to deliver from where to place it | ok | app/frontend/src/pages/ImplementWizard.jsx:459 | none |
| C02 | REQ-010 | y | DONE (W6 rc.2 live: Fast pages/Delta/Recommended; kwalk/runs/rc10a_... | Name it Fast pages (Lakebase), the other option Delta; explain why Lakebase is default and | ok | app/frontend/src/pages/ImplementWizard.jsx:459 | none |
| C02 | REQ-141 | y | DEV | Build wizard "Value at stake" (screenshot): "value at stake is ugly, radio buttons are not | ok | app/frontend/src/pages/ImplementWizard.jsx:459 | none |
| C02 | REQ-142 | y | LIVE-PASS | Build wizard structure: "do not use wizard within wizard style, make it one after the | ok | app/frontend/src/pages/ImplementWizard.jsx:459 | none |
| C02 | REQ-166 | y | OPEN (was: LOCAL (rc2/w-walkfix a2f99bc35, tests green; not on dev,... | (walk finding, rc.1 rehearsal W2) the Build wizard step bar shows 9 labels while the | ok | app/frontend/src/pages/ImplementWizard.jsx:459 | none |
| C03 | REQ-143 | y | LIVE-PASS | "this is very ugly, Genie progress overlay the page not push it to the side" | ok | app/frontend/src/components/MvpProgress.jsx:166 | none |
| C03 | REQ-356 | y | LIVE-PASS | (coordinator, W8) after a reload, the build progress side panel shows the superseded failed v1 | ok | app/frontend/src/components/MvpProgress.jsx:166 | none |
| C03 | REQ-386 | y | LIVE-PASS | (coordinator, W9 live on rc7 build 5) after Try again on an old failed build, | ok | app/frontend/src/components/MvpProgress.jsx:166 | none |
| C03 | REQ-026 | y | DONE (W7 rc.3 live: Start card 1 building, spinner, Go to Build; kw... | Start page run card looks good, shows MVPs running, spinner while building, button to Build | FLAG - Start-page card spinner; not the progress drawer or version | app/frontend/src/components/MvpProgress.jsx:166 | none |
| C04 | REQ-037 | y | OPEN (was: DEV (rc.9 shared verdict fix-parity; rc.8 walk FAIL befo... | Preflight must refuse before the build when the App cannot read a source's metadata / | ok | app/frontend/src/lib/implementWizard.js:3105 | none |
| C04 | REQ-038 | y | LIVE-PASS f80540dd9 (FW1: CTAS copy wording, no grant button) | samples.* tables: say plainly they must be copied (CREATE TABLE AS SELECT); no grant button | ok | app/frontend/src/lib/implementWizard.js:3105 | none |
| C04 | REQ-041 | y | OPEN (was: DEV (dev 87546a08; was LOCAL (rc7/h 869f020d, ready))) | Refusal card: one plain sentence, GRANT and PERMISSION_DENIED only under Details; owner shown as "your | ok | app/frontend/src/lib/implementWizard.js:3105 | none |
| C04 | REQ-042 | y | DEV (dev 87546a08; was LOCAL (rc7/h 869f020d, ready)) | "Check again" must re-check and show the current state, not the stale refusal; no Build | ok | app/frontend/src/lib/implementWizard.js:3105 | none |
| C04 | REQ-131 | y | LIVE-PASS 1dc9051e1 (W2-B 21:02, segmentation walk rc7) final-build... | "keep service principal grants, but when you load groups, etc shouldnot load by users? also | ok | app/frontend/src/lib/implementWizard.js:3105 | none |
| C04 | REQ-137 | y | LIVE-PASS c38000ab0 (WJ: one Permission Required dialog with exact ... | "I told you when you fail for permission, you show a dialog with SQL grant | ok | app/frontend/src/lib/implementWizard.js:3105 | none |
| C04 | REQ-185 | y | LIVE-PASS | (live walk, final agent code on rc7) N01-U01 v4 published App the scratch App (user | ok | app/frontend/src/lib/implementWizard.js:3105 | none |
| C05 | REQ-801 | y | OPEN (row layout irregular) | (Amr verbatim) "when it failed to deploy or run it offer users options, it send | ok | app/frontend/src/lib/implementWizard.js:24 | none |
| C05 | REQ-273 | y | LIVE-PASS | (RW2) an MVP whose publish failed shows no Start again on its card; only Uninstall | ok | app/frontend/src/lib/implementWizard.js:24 | none |
| C05 | REQ-101 | y | OPEN (was: DEV (dev 4f678244+c450272a, rc.2 pending live)) | "build keeps failing, total failure of agentic mode that is supposed to iterate over the | ok | app/frontend/src/lib/implementWizard.js:24 | none |
| C05 | REQ-595e | y | DEV | Report holds every technical failure detail (step, error class, message, scrubbed stack, versions, states, timings); | ok | app/frontend/src/lib/implementWizard.js:24 | none |
| C06 | REQ-063 | y | LIVE-PASS f80540dd9 (FW3: forecast App h1 is the use case name) | App title equals the use case name on the Build page | ok | app/agent/agent/app_shell/web/src/App.jsx:329 | cujc_appcore.mjs |
| C06 | REQ-110 | y | LIVE-PASS f80540dd9 (FW4: Feedback, Report an issue, Reported issue... | Generated MVP App: Feedback and Report an issue are on the left nav; they belong | ok | app/agent/agent/app_shell/web/src/App.jsx:329 | cujc_appcore.mjs |
| C06 | REQ-111 | y | LIVE-PASS 78d3d2361 (RW4: one line, centred, Ask open and closed at... | Generated MVP App header: the use case title sits in the middle, between 'Databricks Inspire | ok | app/agent/agent/app_shell/web/src/App.jsx:329 | cujc_appcore.mjs |
| C06 | REQ-015 | y | DONE (W8 rc.3 MVP live: 6 help icons; kwalk/runs/rc10a_w6/w7/w8) | Tiny help icon on every section; click shows that section's tour | ok | app/agent/agent/app_shell/web/src/App.jsx:329 | cujc_appcore.mjs |
| C06 | REQ-016 | y | DONE (W8 rc.3 MVP live: one tour button in header; kwalk/runs/rc10a... | Tour icon at the top next to the user name, restarts the whole tour | ok | app/agent/agent/app_shell/web/src/App.jsx:329 | cujc_appcore.mjs |
| C06 | REQ-018 | y | DONE (W8 rc.3 MVP live: 10 tour stops in business words; kwalk/runs... | Tour is business oriented: every box in the user's own business terms, what to do, | ok | app/agent/agent/app_shell/web/src/App.jsx:329 | cujc_appcore.mjs |
| C06 | REQ-055 | y | DONE (W9 rc.3 MVP live: header 59px at 1280, one line; kwalk/runs/r... | Header does not wrap at 1280px | ok | app/agent/agent/app_shell/web/src/App.jsx:329 | cujc_appcore.mjs |
| C06 | REQ-168 | y | OPEN (was: INT2 (C2: met, pageTitleLayout 7/7, fail-pre 1) live pen... | (walk finding, rc.1 MVP App the scratch App) at 1440 wide with the Ask panel | ok | app/agent/agent/app_shell/web/src/App.jsx:329 | cujc_appcore.mjs |
| C07 | REQ-061 | y | DEV (eb8fdda2/402e7f27, not walked) | Saving the KPI target works (was 502 ModifyTable read-only) | ok | app/agent/agent/app_shell/web/src/Kpis.jsx:52 | cujc_appcore.mjs |
| C07 | REQ-067 | y | INT2 0de355238 (with REQ-293) live money rebuild pending | Money: every chart and KPI keeps currencies apart; Genie's money figure matches the App's (same | ok | app/agent/agent/app_shell/web/src/Kpis.jsx:52 | cujc_appcore.mjs |
| C07 | REQ-068 | y | DONE (W9 rc.3 MVP live: no snake_case in Settings; kwalk/runs/rc10a... | Measurement text uses business words, no raw column ids | ok | app/agent/agent/app_shell/web/src/Kpis.jsx:52 | cujc_appcore.mjs |
| C07 | REQ-013 | y | DEV | How to measure, set a target, how it is calculated: all in Settings | ok | app/agent/agent/app_shell/web/src/Kpis.jsx:52 | cujc_appcore.mjs |
| C08 | REQ-028 | y | DEV (dev 87546a08; was LOCAL (v15/rc7-F 2e3ea1a3, ready)) | In-App Genie: very short, specific answers; tables as tables | ok | app/agent/agent/app_shell/web/src/AskGenie.jsx:39 | cujc_appassets.mjs |
| C08 | REQ-029 | y | LIVE-PASS c38000ab0 (WG: inline Confirm card, 0 open · 2 done) fina... | Genie acts on rows; "fix this" shows option buttons (mark done etc) | ok | app/agent/agent/app_shell/web/src/AskGenie.jsx:39 | cujc_appassets.mjs |
| C08 | REQ-030 | y | DEV (dev 87546a08; was LOCAL (v15/rc7-F 2e3ea1a3, ready)) | Genie is more active and controls the page | ok | app/agent/agent/app_shell/web/src/AskGenie.jsx:39 | cujc_appassets.mjs |
| C08 | REQ-043 | y | LIVE-PASS 1dc9051e1 (W2-C 21:00, forecast MVP on rc7) final-build s... | Genie Agent must build (sqlglot pin / shared env); Ask Genie never ships Off | ok | app/agent/agent/app_shell/web/src/AskGenie.jsx:39 | cujc_appassets.mjs |
| C08 | REQ-044 | y | OPEN (was: DEV (dev 87546a08; was LOCAL (v15/rc7-F 2e3ea1a3, ready))) | Ask Genie-off text must not expose a UUID or a Python env path | ok | app/agent/agent/app_shell/web/src/AskGenie.jsx:39 | cujc_appassets.mjs |
| C08 | REQ-053 | y | LIVE-PASS 1dc9051e1 (W2-G 20:46, MVP v4 Genie) final-build sample; ... | Genie answer table headers in plain words, not upper-cased SQL aliases | ok | app/agent/agent/app_shell/web/src/AskGenie.jsx:39 | cujc_appassets.mjs |
| C08 | REQ-092 | y | OPEN (was: LOCAL (relb/onto-rc1 87b49125b, tests green; not on dev,... | When the MVP App launches, open the Genie side panel by default to show the | ok | app/agent/agent/app_shell/web/src/AskGenie.jsx:39 | cujc_appassets.mjs |
| C08 | REQ-152 | y | DEV-LIVE-PASS | "Ask Genie is off because this use case's Genie Agent is not ready: ... Invalid | ok | app/agent/agent/app_shell/web/src/AskGenie.jsx:39 | cujc_appassets.mjs |
| C09 | REQ-050 | y | DONE (W9 rc.3 MVP live: search 904->23; kwalk/runs/rc10a_w9) | Work list (Explore) has a search box | ok | app/agent/agent/app_shell/web/src/WorkPage.jsx:26 | cujc_appassets.mjs |
| C09 | REQ-052 | y | INT2 (P83 live: row + drawer Unmerge) final-build sample | Entity matching has merge / unmerge / group actions | ok | app/agent/agent/app_shell/web/src/WorkPage.jsx:26 | cujc_appassets.mjs |
| C09 | REQ-056 | y | DONE (W9 rc.3 MVP live: no raw ids in Work text; kwalk/runs/rc10a_w9) | A row with no label never shows its raw record id in sentences | ok | app/agent/agent/app_shell/web/src/WorkPage.jsx:26 | cujc_appassets.mjs |
| C09 | REQ-057 | y | INT2 (P86 Reopen) live pending | Closed records in Everything behave as specified (read-only bug, root cause unknown) | ok | app/agent/agent/app_shell/web/src/WorkPage.jsx:26 | cujc_appassets.mjs |
| C09 | REQ-064 | y | DEV (dev 87546a08; was LOCAL (v15/rc7-A2 fe3f5c9e, ready)) | Same-label filters share one state: top bar and Work column filter never disagree | ok | app/agent/agent/app_shell/web/src/WorkPage.jsx:26 | cujc_appassets.mjs |
| C09 | REQ-005 | y | INT2 (P83 live: row Unmerge works on c38000ab0) final-build sample | Merging groups must not make row actions disappear (n06_u02) | ok | app/agent/agent/app_shell/web/src/WorkPage.jsx:26 | cujc_appassets.mjs |
| C10 | none named | - | - | - | FLAG | app/agent/agent/app_shell/web/src/Alerts.jsx:231 | cujc_appassets.mjs |
| C11 | REQ-800 | y | OPEN (row layout irregular) | (Amr verbatim) "I want to put full test lane for generated app, user can install, | ok | app/agent/agent/app_shell/web/src/Page.jsx:182 | cujc_appassets.mjs |
| C11 | REQ-079 | y | DEV (dev ddb1691bf, rc.4) | Every App, dashboard, Genie space and alert Inspire creates is tracked by tags on its | ok | app/agent/agent/app_shell/web/src/Page.jsx:182 | cujc_appassets.mjs |
| C11 | REQ-E2E-01 | y | OPEN | "I MUST GET THE E2E working form discovery, value, docs, building MVP, running MVP working | ok | app/agent/agent/app_shell/web/src/Page.jsx:182 | cujc_appassets.mjs |
| C12 | REQ-019 | y | DEV (dev 87546a08; was LOCAL (rc7/names 9cb06ac1)) | Use case card: Open MVP plus links to each built asset (Open App, Open Dashboard, | ok | app/frontend/src/lib/implementControl.js:1055 | cujc_appassets.mjs |
| C12 | REQ-091 | y | DEV (code + tests on origin/dev 1a6a6e12f per sizing_1313.md 12:55;... | Build page side panel: filter for Apps, Dashboards, Genie, Alerts; ticking one filters the list | ok | app/frontend/src/lib/implementControl.js:1055 | cujc_appassets.mjs |
| C13 | REQ-045 | y | DEV (dev 87546a08; was LOCAL (v15/rc7-G c34ee86c, ready)) | Vibe "add a column" must work (Loyalty tier column ended vibe_not_met) | ok | app/frontend/src/components/VibeFeatures.jsx:96 | cujc_vibe.mjs |
| C13 | REQ-046 | y | REOPENED (WD1: N01-U01 v9 "not fully published, with 2 unmet asks")... | Vibe build publishes what was met and lists each unmet ask (no whole-build hold) | ok | app/frontend/src/components/VibeFeatures.jsx:96 | cujc_vibe.mjs |
| C13 | REQ-047 | y | LIVE-PASS 78d3d2361 (RW3: v9 nav has no Performance) | "Remove the X page/section" vibe removes it from nav and page | ok | app/frontend/src/components/VibeFeatures.jsx:96 | cujc_vibe.mjs |
| C13 | REQ-062 | y | LIVE-PASS 78d3d2361 (RW3: decision on v6 still on v9) | A rebuild never drops the decision list (look-only path kept a dashboard with no records) | ok | app/frontend/src/components/VibeFeatures.jsx:96 | cujc_vibe.mjs |
| C13 | REQ-186 | y | LIVE-PASS | (live walk, final code on rc7) N01-U01 v5 "Rebuild the MVP as is" published with | ok | app/frontend/src/components/VibeFeatures.jsx:96 | cujc_vibe.mjs |
| C13 | REQ-204 | y | REOPENED | (live, rc7) N01-U01 "Rebuild the MVP as is" re-asks Genie to write the App page | ok | app/frontend/src/components/VibeFeatures.jsx:96 | cujc_vibe.mjs |
| C13 | REQ-800 | y | OPEN (row layout irregular) | (Amr verbatim) "I want to put full test lane for generated app, user can install, | ok | app/frontend/src/components/VibeFeatures.jsx:96 | cujc_vibe.mjs |
| C14 | REQ-241 | y | DEV | (FW3, rc7 f80540dd9, N01-U02) after a keep-previous publish (v6 live, v7 side App) the Build | ok | app/agent/agent/app_shell/web/src/PlanVersions.jsx:45 | cujc_vibe.mjs |
| C14 | REQ-356 | y | LIVE-PASS | (coordinator, W8) after a reload, the build progress side panel shows the superseded failed v1 | ok | app/agent/agent/app_shell/web/src/PlanVersions.jsx:45 | cujc_vibe.mjs |
| C14 | (roll back: no REQ) | - | - | - | FLAG - no ledger row covers roll back to an earlier version | not found (versions list: app/agent/agent/app_shell/web/src/PlanVersions.jsx:45) | cujc_vibe.mjs |
| C15 | REQ-235 | y | LIVE-PASS 78d3d2361 (RW3: side App v9 reads its data, records 200, ... | (FW5, rc7 f80540dd9) keep-previous vibe rebuild of N06-U01 published side App the scratch App, but | ok | app/frontend/src/lib/implementWizard.js:567 | cujc_vibe.mjs |
| C15 | REQ-238 | y | DEV | (FW3, rc7 f80540dd9, N01-U02 v7) the side App's Genie Agent fails its checks: "uses table | ok | app/frontend/src/lib/implementWizard.js:567 | cujc_vibe.mjs |
| C15 | REQ-241 | y | DEV | (FW3, rc7 f80540dd9, N01-U02) after a keep-previous publish (v6 live, v7 side App) the Build | ok | app/frontend/src/lib/implementWizard.js:567 | cujc_vibe.mjs |
| C15 | REQ-259 | y | INT2 | (RW3, rc7 78d3d2361, N01-U02 v9 side App) the side App's Genie Agent is not built: | ok | app/frontend/src/lib/implementWizard.js:567 | cujc_vibe.mjs |
| C15 | REQ-260 | y | OPEN | (RW3) person-facing status shows raw table names, TABLE_OR_VIEW_NOT_FOUND and GRANT commands; says "v8 stays live" | ok | app/frontend/src/lib/implementWizard.js:567 | cujc_vibe.mjs |
| C16 | REQ-104 | y | DEV (code + tests on origin/dev 1a6a6e12f per sizing_1313.md 12:55;... | Build next on the Build page (use cases that share the same data): no full | ok | app/frontend/src/components/BuildNext.jsx:228 | none |
| C17 | REQ-339 | y | LIVE-PASS | (Amr) "unistall all is broken, this is crtitical and must go into the customer RC" | ok | app/frontend/src/pages/ImplementPage.jsx:2038 | cujc_lifecycle.mjs |
| C17 | REQ-354 | y | DEV | (coordinator, W8 live on rehearsal 2c590ad1f) Uninstall all on N02-U01 (session <id>, built under an | ok | app/frontend/src/pages/ImplementPage.jsx:2038 | cujc_lifecycle.mjs |
| C17 | REQ-445 | y | NO STATE CELL (row layout irregular) | (Amr) "not enough, you need to test app vibe of app, uninstall, genie in app, | ok | app/frontend/src/pages/ImplementPage.jsx:2038 | cujc_lifecycle.mjs |
| C17 | REQ-460 | y | OPEN (row layout irregular) | (AskUserQuestion answer to coordinator 03, verbatim) "You need to warn user that uninstslling this, will | ok | app/frontend/src/pages/ImplementPage.jsx:2038 | cujc_lifecycle.mjs |
| C17 | REQ-800 | y | OPEN (row layout irregular) | (Amr verbatim) "I want to put full test lane for generated app, user can install, | ok | app/frontend/src/pages/ImplementPage.jsx:2038 | cujc_lifecycle.mjs |
| C18 | REQ-802 | y | OPEN (row layout irregular) | (Amr verbatim) "user can select multip use case and undeploy all apps at once similar | ok | app/frontend/src/components/UninstallManyDialog.jsx:9 | cujc_lifecycle.mjs |
| C19 | REQ-802 | y | OPEN (row layout irregular) | (Amr verbatim) "user can select multip use case and undeploy all apps at once similar | FLAG - text covers bulk undeploy only; bulk build 'mirror' has no own REQ row | app/frontend/src/components/ValueBulkBar.jsx:12 | cujc_buildpage.mjs |
| C20 | REQ-594d | y | OPEN | External data: Databricks Marketplace listings; Request Access when not installed, then used | ok | app/frontend/src/components/value/StepMacro.jsx:38 | cujc_lifecycle.mjs |
| C20 | REQ-774 | y | OPEN: wireframe v2 (row layout irregular) | (Amr verbatim) "also where is the part where you bring in data form UN, worldbank, | ok | app/frontend/src/components/value/StepMacro.jsx:38 | cujc_lifecycle.mjs |
| C21 | REQ-800 | y | OPEN (row layout irregular) | (Amr verbatim) "I want to put full test lane for generated app, user can install, | ok | not found | none |
| C21 | REQ-801 | y | OPEN (row layout irregular) | (Amr verbatim) "when it failed to deploy or run it offer users options, it send | FLAG - failure-path options; C21 goal is the happy-path test lane | not found | none |
| C21 | REQ-AUD-09 | y | PARTIAL | installer user sees tables, starts discovery, builds MVP, uninstalls, end to end, "journey as smooth | ok | not found | none |
| C22 | REQ-023 | y | DONE (v1.5.3-rc.0 live 00:29: renamed N01-U02 inline, shows on Revi... | Users can edit use case names; Inspire follows them everywhere | ok | app/frontend/src/components/UseCaseCard.jsx:52 | none |
| C22 | REQ-144 | y | DEV | Walk finding from the same screenshot: after a rename the Build page shows the new | ok | app/frontend/src/components/UseCaseCard.jsx:52 | none |
| C22 | REQ-155 | y | LOCAL | (screenshot) rehearsal Build card still reads "Protect Tokyo Tidbits Card Payments from Fraud LossesProtect Tokyo | ok | app/frontend/src/components/UseCaseCard.jsx:52 | none |
| C22 | REQ-063 | y | LIVE-PASS f80540dd9 (FW3: forecast App h1 is the use case name) | App title equals the use case name on the Build page | ok | app/frontend/src/components/UseCaseCard.jsx:52 | none |
| C23 | REQ-011 | y | DEV 734886e3d (dev 11-19: siblings list read from the implement tab... | Use cases dropdown next to user name to switch to other use cases of the | ok | app/agent/agent/app_shell/web/src/CaseMenu.jsx:12 | cujc_appcore.mjs |
| C23 | REQ-065 | y | DEV (dev 87546a08; was LOCAL (v15/rc7-A2 fe3f5c9e, ready)) | Use cases dropdown lists every delivered use case of the business, and stays fresh after | ok | app/agent/agent/app_shell/web/src/CaseMenu.jsx:12 | cujc_appcore.mjs |
| C24 | REQ-013 | y | DEV | How to measure, set a target, how it is calculated: all in Settings | ok | app/agent/agent/app_shell/web/src/Feedback.jsx:121 | cujc_appcore.mjs |
| C24 | REQ-110 | y | LIVE-PASS f80540dd9 (FW4: Feedback, Report an issue, Reported issue... | Generated MVP App: Feedback and Report an issue are on the left nav; they belong | ok | app/agent/agent/app_shell/web/src/Feedback.jsx:121 | cujc_appcore.mjs |
| C24 | REQ-054 | y | DEV (dev 87546a08; was LOCAL (v15/rc7-A2b c82175ea, ready)) | Disabled Save buttons say what is missing | ok | app/agent/agent/app_shell/web/src/Feedback.jsx:121 | cujc_appcore.mjs |
| C24 | REQ-049 | y | SUPERSEDED by REQ-110 (Amr 11-12 02:15: "Feedback and Report an iss... | Impact, Feedback and Reported issues reachable in the App nav; "Report an issue" opens a | FLAG - ledger status SUPERSEDED by REQ-110 | app/agent/agent/app_shell/web/src/Feedback.jsx:121 | cujc_appcore.mjs |

## FLAG rows
- C01 REQ-091: text is the Build-page side-panel asset filter (C12 goal), not card states.
- C03 REQ-026: Start-page card spinner; not the progress drawer or version.
- C10, no REQ id in the catalog for this goal (Generated App alerts: preview, save, pause, delete an alert (no subscriber left behind)); alerts have no REQ row.
- C14, roll back has no REQ row: grep of the ledger for roll back / rollback / restore a version finds none, so the catalog goal is not covered by any REQ (UI: roll back not found; version list is PlanVersions.jsx:45).
- C19 REQ-802: text covers bulk undeploy only; bulk build 'mirror' has no own REQ row.
- C21 REQ-801: failure-path options; C21 goal is the happy-path test lane.
- C24 REQ-049: ledger status SUPERSEDED by REQ-110.

## Counts
- REQ references checked: 94 (catalog cells; 81 unique ids); missing from ledger: 0; FLAG rows: 7 (4 REQ rows with text/goal mismatch, 1 SUPERSEDED REQ row, 2 catalog coverage gaps with no REQ id: C10 alerts, C14 roll back).
- Non-REQ items in the REQ column, not checked: BUG-01 M4 (C01), BUG-01 M1 (C04), 'rule 7' (C02), 'implement/alerts routes, rule 7' (C10), sub-tags such as (jobs work), (vibe), (uninstall), (mirror), (T-E2E-05).
