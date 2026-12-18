# c104w32r2 result (REQ-346, REQ-357, REQ-409, REQ-531, REQ-076) - continues c104w32r1
Carried over from c104w32: dry-run release v1.6.2-rc.8 of origin/dev d136a950c (leak scan 0 hits, nothing published); catalog c98_wk8_inst on my-gcp (existing, none created).
c104w32 installer run 1058870018747809 on my-gcp: INTERNAL_ERROR FAILED. Root cause (infrastructure): step_create_app_and_find_sp raised "App compute did not reach ACTIVE after 5 minutes (still STARTING)". The App compute was ACTIVE afterwards; not a product defect.
Resubmitted once on my-adp (same staged release, catalog amrali_semunity, existing, none created): scratch App inspire-c98-c104w32r1, workspace folder c98c104w32r1, installer run 462744272718814 submitted 20:38Z.
Created for D-33 cleanup: my-gcp App inspire-c98-c104w32 (+ its workspace folder c98c104w32, schemas in c98_wk8_inst); my-adp App inspire-c98-c104w32r1 (+ folder c98c104w32r1, schemas in amrali_semunity).
Rows not yet walked: REQ-346, REQ-357, REQ-409, REQ-531, REQ-076.

Installer run 462744272718814 on my-adp: SUCCESS (build v1.6.2-rc.8 of origin/dev d136a950c, App inspire-c98-c104w32r1, served assets index-BWby2VSo.js / index-BHxzpTyg.css).
SETUP-SKIP PASS walk run 344094940818995 my-adp: /api/defaults envSkipsSetupWizard=true, no Setup Wizard text; 1440x900 and 1280x800, 0 console errors, 0 page errors, 0 4xx/5xx; shots SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png (in the run's workspace folder, deleted by D-33).
REQ-346 BLOCKED no live MVP build walked: needs a source-table fixture, grants for the walk identity and App SP on it, and a discovery run plus build (lifecycle.mjs --tables --database --warehouse); no source fixture with a method-only repair exists on my-adp, so not attempted in this 2400s session. Behaviour is on dev (rc2_choice_guard_test.py 9/9, f677f63dc); live proof still owed.
REQ-357 BLOCKED not walked: needs a whole-data build on a 6-product table (fixture not present on my-adp, not created). Live proof still owed.
REQ-409 BLOCKED not walked: needs a second, non-installer identity to start a Discover and Build run on a schema-mode install; none available to the walk. Ledger notes run-as-me was removed (759a0c82d on dev). Live proof still owed.
REQ-531 BLOCKED not walked: needs a built App whose shell answers a population question (compared {x,mean,sd,band,rank}); no built App existed. Fail-first test a99219024 is on dev. Live proof still owed.
REQ-076 BLOCKED not walked: needs a document job with Create Excel workbook enabled and the .xlsx opened; no run exists. Live proof still owed.
D-33 cleanup: deleted App inspire-c98-c104w32r1 (my-adp, DELETING) and App inspire-c98-c104w32 (my-gcp, DELETING); deleted the walk results folder c104w32r2_20261218T204758Z. Not deleted: workspace folder /Workspace/Shared/inspire-ai/apps/inspire-c98-c104w32r1 and the installer schemas in amrali_semunity and c98_wk8_inst (shared, not attributable as mine; left, listed). No catalog created, no app code changed.
No row is PASS except SETUP-SKIP; the five REQ rows stay open with the live walk owed.
DONE 36bff12fd
