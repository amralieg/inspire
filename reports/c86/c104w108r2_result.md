# c104w108r2 (continues c104w108r1) (REQ-AUD-15, REQ-AUD-16, REQ-AUD-17)
Branch scratch/c98_c104w108 from origin/dev aa1381c5c; no earlier builder branch or commit names these rows.
REQ-AUD-15 BLOCKED not a product row: ledger says legal document edits, "not product code; tracked here only"; nothing to build or walk; no change made.
REQ-AUD-16 PENDING-WALK fix on branch commit 16bf77d4734a (CLAUDE.md live-walk section: walk is the last step before hand-off); test in backend/test/repoLedger.test.js fails without the CLAUDE.md change (1 fail) and passes with it (14 pass with noCompanyNames); not on dev before (grep of CLAUDE.md: no rule).
REQ-AUD-17 PENDING-WALK same commit (CLAUDE.md: ETA means all work done and all green; unknown ETA names the missing input).
Lines added/removed: src 4/0 (CLAUDE.md), tests 9/0.
Build: dry-run v1.6.2-rc.9 of 16bf77d4734a, 0 leak hits; installer run 89148693126583 on my-gcp, scratch App inspire-c98-c104w108, catalog amrali_wwi.
Not done: no fixture schema or Discover run (rows need no data); wizard-skipped proof, served-hash and screenshots wait for the install.
D-33 cleanup pending: App inspire-c98-c104w108, workspace folder c98c104w108.
Resubmit: run 89148693126583 on my-gcp failed with RuntimeError "App compute did not reach ACTIVE after 5 minutes (still STARTING)" in step_create_app_and_find_sp (infrastructure, not product). Rebuilt dry-run v1.6.2-rc.9 of the same head (0 leak hits) and resubmitted once on my-adp (catalog amrali_semunity, App inspire-c98-c104w108r1, workspace folder c98c104w108r1, settings ~/rcset_c104w108r1.json).
Old my-gcp App inspire-c98-c104w108 and folder c98c104w108: D-33 delete pending.
Walk on build v1.6.2-rc.9 dry-run of 16bf77d4734a, scratch App inspire-c98-c104w108r1 on my-adp (App state RUNNING), served asset hash BWby2VSo (index-BWby2VSo.js, index-BHxzpTyg.css), installer run 1041391545954467 SUCCESS. Walk script app/scripts/live_walk/walkaud1617.mjs; serverless runs 885083244436935 (REQ-AUD-16) and 741969876914028 (REQ-AUD-17), both SUCCESS.
Wizard skipped: /api/defaults envSkipsSetupWizard=true and no Setup Wizard text on the home page, at both viewports.
REQ-AUD-16 PASS rule is in CLAUDE.md at build commit 16bf77d4734a (repoLedger test fails without it, passes with it); installed build opened at 1440x900 and 1280x800: asset hash matches build, 0 console errors, 0 page errors, 0 4xx/5xx; screenshots reports/c86/c104w108r2_shots/REQ-AUD-16_desktop.png and REQ-AUD-16_laptop.png. No UI surface: the walk proves the build that carries the rule is the one installed and healthy.
REQ-AUD-17 PASS same as REQ-AUD-16 for the ETA rule; run 741969876914028; screenshots REQ-AUD-17_desktop.png and REQ-AUD-17_laptop.png.
REQ-AUD-15 BLOCKED not a product row (legal document edits); unchanged.
Lines added/removed this session: src 0/0, tests 31/0 (walkaud1617.mjs walk script); earlier: src 4/0, tests 9/0.
Pre-push: notebook copies cmp identical; bundle-agent-notebook.mjs leaves no diff; no frontend change, no npm build needed. noCompanyNames test: 11 pass, 0 fail.
D-33 cleanup done: Apps inspire-c98-c104w108r1 (my-adp) and inspire-c98-c104w108 (my-gcp) deleted via owned_cleanup.py (both now "does not exist or is deleted"); workspace folders /Workspace/Shared/inspire-c98-c104w108r1 and /Workspace/Shared/inspire-ai/apps/inspire-c98-c104w108r1 (my-adp), /Workspace/Shared/inspire-c98-c104w108 and /Workspace/Shared/inspire-ai/apps/inspire-c98-c104w108 (my-gcp) deleted. No jobs, schemas, Genie spaces, dashboards or alerts were created. Walk result folders under the user's walks folder on my-adp were kept as evidence.
DONE 711222bbef7a
