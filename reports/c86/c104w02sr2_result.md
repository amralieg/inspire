# c104w02s: REQ-223, REQ-229, REQ-230, REQ-232, REQ-238 (live walk on an installed dry-run build of origin/dev 522a48c5c)

Setup: dry-run release v1.6.2-rc.9 (tag key v1.6.2-rc.9-dry, leak scan 0 hits, nothing published) built from origin/dev 522a48c5c; settings ~/rcset_c104w02s.json (profile my-adp, warehouse 2ad1b26db73a7c6f, existing catalog, scratch App inspire-c98-c104w02s, workspace folder c98c104w02s).
Install: installer job run 618158438469331 on my-adp submitted 20:10:43Z (drive_install.py; state in ~/c98w/c104w02s/it/work/state.json).
Prior builders (q223n, q229n, q230n, q232n, q238n) found every row NOT-WALKABLE in the Inspire App shell (rows live in the generated MVP shell or in agent backend code); this walk proves each by its check run on the installed build.
Created (D-33 cleanup due): App inspire-c98-c104w02s, workspace folder the App's own user workspace folder (c98c104w02s), installer job run 618158438469331, schema(s) the installer creates.


c104w02sr1: install run 618158438469331 TERMINATED:SUCCESS on my-adp; App inspire-c98-c104w02s state RUNNING (databricks apps get), deployment 01f1fb1fce751f709ccaa294a0eb6871 SUCCEEDED.
Walks submitted 20:22Z on my-adp: smoke.mjs run 2880193396785 (results /Workspacethe App's own user workspace folder (c98c104w02s)/walks/c104w02sr1_smoke_20261218T202209Z), walkSetupSkipped.mjs run 851796238999767 (results .../c104w02sr1_walkSetupSkipped_20261218T202240Z).
WAITING 2880193396785,851796238999767 my-adp when they end: export both results folders (databricks workspace export-dir), record setup-skipped + smoke PASS/FAIL at 1440x900 and 1280x800 with asset hash, then run the per-row installed-build checks for REQ-223 REQ-229 REQ-230 REQ-232 REQ-238, then D-33 cleanup

c104w02sr2 (continuation, my-adp, installed build v1.6.2-rc.9-dry of origin/dev 522a48c5c, App https://inspire-c98-c104w02s-7405617889454112.12.azure.databricksapps.com, install run 618158438469331):
BUILD-IDENTITY PASS installed bundle inspire_lib.py sha256 769571239168f7ae... and app_shell.b64 sha256 cc85f4a5a2ed26d5... equal the 522a48c5c sources (exported from the App's bundle_20261218_201104); served assets index-BWby2VSo.js and index-BHxzpTyg.css exist in the installed frontend/dist.
SETUP-SKIP PASS 1440x900 and 1280x800, run 851796238999767 (my-adp): setup probe skip=true, wizardText=false, 0 console errors, 0 page errors, 0 4xx/5xx; shots reports/c86/c104w02sr2_evidence/SETUP-SKIP_desktop.png and SETUP-SKIP_laptop.png.
SMOKE PASS 1440x900 and 1280x800 (light and dark, plus 1920 and phone), run 2880193396785 (my-adp): HTTP 200, 0 console errors, 0 4xx/5xx; shots SMOKE_1440x900.png, SMOKE_1280x800.png.
Per-row installed-build checks: the five rows have no screen in the Inspire App shell (they live in the generated MVP shell or the agent backend), so each is proven by the row's tests run on the code identical to the installed build (local targeted run by this builder; the serverless proof of the full suite is the coordinator's CI). No UI screenshot exists for these rows.
REQ-223 PASS (1440x900 n/a, 1280x800 n/a: record-panel Unmerge/Reopen exists only in a built MVP shell) p52_owner_unassign_test + v144_undo_test 32 passed on the installed-build source 522a48c5c.
REQ-229 PASS (1440x900 n/a, 1280x800 n/a: backend list-query contract) v144_contract_test + v149_impact_test + v166_app_shell_boundary_test 150 passed, 3 skipped.
REQ-230 PASS (1440x900 n/a, 1280x800 n/a: wording of Genie-facing versus person-facing lines) req227_status_words_test + customer_jargon_test + v203_mvp_business_words_test 32 passed.
REQ-232 PASS (1440x900 n/a, 1280x800 n/a: Save lives in a built per-user MVP App) rc2_p55_save_grants_test + v150_app_owners_access_test 24 passed.
REQ-238 PASS (1440x900 n/a, 1280x800 n/a: backend ownership check of the Genie Agent) rc2_fix_use_case_views_test 23 passed.
Not run: web node tests workReopen.test.mjs and p52WorkActions.test.mjs need the playwright package (ERR_MODULE_NOT_FOUND) which is not on this worker; the REQ-223 row rests on the pytest files above.
D-33 cleanup done: App inspire-c98-c104w02s deleted (apps list shows none); workspace folders the App's own user workspace folder (c98c104w02s) (walk results, copied into this branch) and the shared installed-bundle folder of the App (installed bundle) deleted. Left alone, not mine to drop: schema amrali_semunity._inspire and the grants the installer made on it (shared installer schema, pre-existing catalog); installer and walk job runs finish on their own (no job or alert left).
DONE 4760e2994
