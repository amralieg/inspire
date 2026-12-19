# c104w65 result (base origin/dev a02fed1a7)

Code verdicts (no source change; branch head = origin/dev, so no bundle or notebook change; lines added/removed src 0/0, tests 0/0):
REQ-771 ON-DEV 7c645a603, d95a0d930 (value Edit panel: Keep / Let me add manually / Recalculate; manual value without number, owner or reason answers 400) | test app/frontend/test/ui/c33ValueEditPanel.ui.test.mjs
REQ-772 ON-DEV b5cdbffbd, 50303ee88 (value wizard v4 steps fit 1440x900 and 1280x800; formula placement superseded by D-C52-28, top per REQ-773) | test c33Wz7WizardSteps.ui.test.mjs
REQ-773 ON-DEV 7e1259f64, 3dc8b65cb (formula bar under the title on every step and the story, all calculations kept) | test c33Wz2FormulaBar.ui.test.mjs
REQ-774 ON-DEV 3471fdcc2 (Marketplace read in place, Public data sources card) | tests c33Wz4Marketplace.test.js, req507MacroSources.test.js, c33Wz4PublicData.ui.test.mjs
REQ-775 NOT-CODE (process ask; enforcement is global rule section 1 and ledger REQ-778), nothing to build in app/

Live walk: dry-run release v1.6.2-rc.9 built from a02fed1a7, installing on scratch App inspire-c98-c104w65 (my-gcp, catalog amrali_wwi).

BUILD dry-run v1.6.2-rc.9 of a02fed1a7 (leak scan 0 hits), staged in the workspace folder c98c104w65/v1.6.2-rc.9; settings ~/rcset_c104w65.json on inspire-w10 (copy of the sibling c104w62 settings, App inspire-c98-c104w65, catalog amrali_wwi).
INSTALL submitted: installer run 910997515330442 on my-gcp, App inspire-c98-c104w65.
WALK SCRIPT pushed: app/scripts/live_walk/walkc104w65.mjs (rows REQ-771..774, both viewports, shots named <REQ>_<vp>.png). It needs --session <run id with a value use case>; the shared _inspire tables are not readable by this identity, so list sessions through the installed App (/api/runs from a walk page) after the install ends. Submit with submit_walk.py --profile my-gcp --app <App URL> --base /Workspace/Users/amr.ali@databricks.com/walks walkc104w65.mjs c104w65 -- --session <id>.
REQ-775: no UI surface (process ask); record NOT-CODE verdict, no walk.
D-33 to do at the end: delete App inspire-c98-c104w65 and the installer/walk jobs it created (names recorded here). Nothing deleted yet.
RESUME c104w65r1: run 910997515330442 ended FAILED (infrastructure: "App compute did not reach ACTIVE after 5 minutes (still STARTING)" in step_create_app_and_find_sp). Compute is ACTIVE now; resubmitted the same staged dry-run release v1.6.2-rc.9 on the same my-gcp App (same profile because the scratch App, warehouse and staged release live there; no source change, lines added/removed src 0/0, tests 0/0).
INSTALL resubmitted: installer run 674759715284785 on my-gcp, App inspire-c98-c104w65 (staged on inspire-w10 under ~/c98w/c104w65/it/work, settings ~/rcset_c104w65.json).
RESUME c104w65r2: install run 674759715284785 SUCCESS on my-gcp. App inspire-c98-c104w65 RUNNING; /api/health 200 (agentVersion v1.6.2-rc.9); /api/defaults 200 with envSkipsSetupWizard true (wizard skipped, REQ-772 precondition PASS); served asset index-BWby2VSo.js.
Sessions on the App (/api/inspire/sessions): 7, every use case has estimate status set_rule, so none has a calculated value yet; REQ-771 Edit panel is not reachable on this App unless a value is calculated (walk will record it).
WALK submitted: serverless run 231660942952040 on my-gcp, session 1797624786326567428, results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w65r2_20261218T225853Z
RESUME c104w65r3: run 231660942952040 FAILED because the walk exited rc=1, not infrastructure. Per row (both viewports, 0 console errors, 0 page errors, 0 4xx/5xx, App build v1.6.2-rc.9, asset index-BWby2VSo.js): REQ-771 PASS (Edit panel with Keep / add manually / Recalculate found), REQ-772 PASS (9 steps fit 1440x900 and 1280x800), REQ-773 PASS (formula bar on every step and the story), REQ-774 FAIL "market/public data step never reached". Shots REQ-771/772/773 desktop and laptop in the walk folder c104w65r2_20261218T225853Z/shots.
ROOT CAUSE REQ-774: the walker's first use case plan has no economic factors, and the wizard shows the "Market and public data" step only then (app/frontend/src/components/CalculateValueDialog.jsx lines 133-135). The step is absent by design for that plan; the product is unchanged. Walker fix: --nth <k> picks the k-th Calculate/Edit value button (walkc104w65.mjs; src 2/2 lines, tests 0/0).
WALK resubmitted on my-gcp with --nth 1 (second use case): run 130911530720901, results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w65r3_20261218T230625Z.
REQ-775 NOT-CODE (process ask).
RESUME c104w65r4: run 130911530720901 FAILED as a walk verdict (rc=1), not infrastructure. All four rows ran on App build v1.6.2-rc.9 (asset index-BWby2VSo.js), 0 console errors, 0 page errors, 0 4xx/5xx at 1440x900 and 1280x800: REQ-771 PASS, REQ-772 PASS, REQ-773 PASS (shots in walk folder c104w65r3_20261218T230625Z/shots), REQ-774 FAIL: the "Market and public data" step showed only the factor sliders; no [data-macro-source-row], no Delta table line, no Marketplace path.
ROOT CAUSE REQ-774 (product): page macro:sources (the Public data sources card) in app/frontend/src/components/value/StepMacro.jsx was never navigated to by any code, and CalculateValueDialog.jsx rendered StepMacro only when the plan had economic factors. FIX: StepMacro shows the sources card when the plan has no economic factors; with factors the offer page gets "See the public data sources" and the card has "Use public data" / "Back"; the dialog always renders StepMacro on the market step. Test: WZ4-H in app/frontend/test/ui/c33Wz4PublicData.ui.test.mjs fails before (4 pass 1 fail) and passes after (5 pass). c33Wz7WizardSteps.ui.test.mjs does not load on this box with or without the change (unchanged). Lines added/removed: src 11/2, tests 11/0.
REQ-775 NOT-CODE (process ask).
FIX pushed 6cb9111d8 (REQ-774 Public data sources card reachable). Dry-run release v1.6.2-rc.8 built from 6cb9111d8 (leak scan 0 hits; tag rc.8 because tags must be single-digit and the agent is v1.6.2), settings ~/rcset_c104w65r4.json on this Arclet (inspire-w6), staged in workspace folder c98c104w65/v1.6.2-rc.8.
INSTALL submitted: installer run 357306387775878 on my-gcp, App inspire-c98-c104w65 (replaces rc.9).
D-33 to do at the end: delete App inspire-c98-c104w65 and the installer/walk jobs; nothing deleted yet.
RESUME c104w65r5: install run 357306387775878 SUCCESS on my-gcp; App inspire-c98-c104w65 RUNNING (deployment 01f1fb42, Traffic switched successfully). Walk submitted with --session 1797624786326567428 --nth 1: serverless run 1017110395705224 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w65r5_20261219T003957Z. Source change none in this session (lines src 0/0, tests 0/0).
RESUME c104w65r6: run 1017110395705224 ended as a walk verdict (rc=1), not infrastructure. App build v1.6.2-rc.8, results folder c104w65r5_20261219T003957Z, 0 console errors, 0 page errors, 0 4xx/5xx at 1440x900 and 1280x800: REQ-771 PASS, REQ-772 PASS, REQ-773 PASS (shots in that folder), REQ-774 FAIL "sources=0 marketplace=0".
ROOT CAUSE REQ-774 (walker): with economic factors the market step opens on the offer page, and the Public data sources card sits behind its "See the public data sources" button (StepMacro.jsx macro:offer); the walker counted rows without opening it. FIX: walkc104w65.mjs clicks that button, waits for [data-macro-source-row], then Back. Lines added/removed: src 0/0, tests 0/0 (walker +7/0).
REQ-775 NOT-CODE (process ask).
WALK resubmitted with --nth 1: serverless run 917355395439714 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w65r6_20261219T005252Z.
D-33 to do at the end: delete App inspire-c98-c104w65 and the installer/walk jobs; nothing deleted yet.
RESUME c104w65r7: walk run 917355395439714 (my-gcp) TERMINATED:SUCCESS, rc=0; results in /Workspace/Users/amr.ali@databricks.com/walks/c104w65r6_20261219T005252Z (walk.log, results.json, shots/). App build v1.6.2-rc.8, 0 console errors, 0 page errors, 0 4xx/5xx at 1440x900 and 1280x800.
REQ-771 PASS 1440x900 and 1280x800, shots/REQ-771_desktop.png and REQ-771_laptop.png, run 917355395439714, branch head 4996fb67f
REQ-772 PASS 1440x900 and 1280x800, shots/REQ-772_desktop.png and REQ-772_laptop.png, run 917355395439714
REQ-773 PASS 1440x900 and 1280x800, shots/REQ-773_desktop.png and REQ-773_laptop.png, run 917355395439714
REQ-774 PASS 1440x900 and 1280x800: "See the public data sources" opened, sources=6 marketplace=1 (desktop) / marketplace=4 (laptop), shots/REQ-774_desktop.png and REQ-774_laptop.png, run 917355395439714
REQ-775 NOT-CODE (process ask).
Lines added/removed this session: src 0/0, tests 0/0.
D-33 cleanup: App inspire-c98-c104w65 deleted on my-gcp (state DELETING, then "does not exist or is deleted"). Installer/walk serverless runs were one-off submit runs (no persistent job created by this branch found by name); the "go/inspire - Match walk/Lifecycle check/MVP" jobs on my-gcp were not created by this builder and were left alone. No catalogs, dashboards, alerts or Genie spaces created.
DONE 7ef34b5be
