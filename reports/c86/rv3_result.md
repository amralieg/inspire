REQ-059 ON-DEV 186454c69 customer_jargon_test+rc13_label_step_test 19/19 (ledger row is stale: jargon gate on dev; live grep of generated pages not run)
REQ-061 ON-DEV eb8fdda2,402e7f27,c1f067f2c c47pin_req061_test 5/5 (shared batch with REQ-062 files)
REQ-062 ON-DEV fb4332183,62b0235d7,8077b3e03 c47pin_req062_rebuild_decisions_test+c52_req062_decision_list_name_test (batch 5/5)
REQ-063 ON-DEV rc2_app_title_test 9/10; the 1 red (test_a_rolled_back_app_keeps_the_title_its_saved_version_had) is an IndexError in the test's fake runner on dev (the stub _implement_genie_loop assignment is bypassed, a stale harness); not touched, decided test; needs a coordinator look
REQ-064 ON-DEV 700cec8f3,87546a08 req064TopBarWorkFilter.test.mjs 7/7 (batch with c47pin_req069 and jargonGate)
REQ-065 ON-DEV 5ab4475e5,e15c68503,6a95b05bd,2c8c9bf4d v261_siblings_test 12/12 (batch with c47pin_req080)
REQ-066 ON-DEV mainBundle.ui.test.mjs 7/7 (batch with buildValueEstimate and valueRunKinds ui); ledger row already notes live main bundle 607,274 B vs 1,300,000 limit
REQ-067 ON-DEV f151ab47f,53f468dad,603057533,d37f2fab8,0cbee9dd8 v296_genie_money_parity_test: 1 error in 0.49s
REQ-069 ON-DEV 04a18b29b c47pin_req069.test.mjs 7/7 (batch of 3 web tests)
REQ-070 OPEN dev green not proven: ledger notes CI run failure on dev 6574868e; fixes landed (2f36f696a,2b39ae85e wizPlanSortMultiObject 14/14 batch) but full-suite green needs the serverless CI run
REQ-072 OPEN live walk of every App mode never done (not code; only K13-01 audience fix 3205f8083 is on dev, no test cites REQ-072); needs MVP App walk
REQ-076 ON-DEV ba5883d46 rc14_documents_test+rc14_key_measure_test+rc14_list_drop_test 13/13 (ledger says not on dev: stale, ba5883d46 is an ancestor of origin/dev)
REQ-077 ON-DEV ba5883d46,920c80e31 rc7_fix_docs_test+rc7_nodocs_dispatch_test+rc7_documents_rebuild_test 10/10
REQ-078 ON-DEV 9c9dc5967,c61aa0211,41b60dbc6 valueRunKinds+c44Units+valueEstimate backend 27/27
REQ-079 ON-DEV ddb1691bf,e80ada8d6 v192_job_asset_tags_test (batch with c47pin_req081 and c2_groups_read_once 75/75)
REQ-080 ON-DEV 04a18b29b c47pin_req080_test (batch with v261_siblings 12/12); live 10M build not proven
REQ-081 ON-DEV 04a18b29b c47pin_req081_test (batch 75/75)
REQ-082 ON-DEV ed205fd30,e80ada8d6 appAccess+waitingOwner web 8/8; appReads backend batch 44/44
REQ-083 ON-DEV c2_groups_read_once_test (batch 75/75); d760f3a79 not an ancestor of dev, the test passes on dev regardless
REQ-096 ON-DEV 9c9dc5967,d4ad9db40 valueRunKinds.ui.test.mjs (ui batch 7/7), valueTotals backend 44/44 batch
REQ-451 ON-DEV 9c9dc5967,1147b58c8,cd8c2084a c44Units.test.js 27/27 batch (units beside value inputs)
REQ-078/096/451-status (FX-34b) ON-DEV 9c9dc5967,1e1d6a072 139299bc7 ancestor of dev; fail-first tests in valueRunKinds 27/27
No code changes made, no fixes, no walks. No Apps/jobs created (D-33: none). Notebook bundle: no diff after scripts/bundle-agent-notebook.mjs.
Not run: noCompanyNames passed 14/14 in the wizPlan batch.
DONE 7dacda736
