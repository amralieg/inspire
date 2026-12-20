FIXED a7d1e76a3 frontend unit 2/6 L6c: no small-text in the shared files (UseCaseRow.jsx:106 text-[11px] -> text-xs; req508Lint passes locally, 2/2)
OPEN frontend unit 1/6, 3/6 are green on a415b6374 (run 50558170512); browser suites 2/4, 4/4 and the checks job still running, logs unreadable until the run ends
FIXED 1b7fcfdbd backend exactJsonSites: agentPublish.js read the notebook with a bare JSON.parse; now parseExactJson (backend/test/exactJsonSites.test.js 3/3 pass)
FIXED 1b7fcfdbd backend inspireSetup deploy-step test: the installer wait constants were a tuple assignment the test loader cannot read; split into plain assignments (inspireSetup.test.js 15/16 pass)
STALE backend inspireSetup "installer gives the app service principal volumes...": REQ-1476 (d21425490) added 3 inspire_output calls (mkdirs, get-status, CAN_MANAGE) to step_grant_permissions without updating the decided test's expected patched list (backend/test/inspireSetup.test.js:216); fix needs an Opus-approved expected-value change
FIXED 4214e0e45 frontend unit 4/6 saveButtonWhy: ValueEditPanel SaveButton now passes why (names the missing number, by whom, reason); test passes 2/2
FIXED 4214e0e45 frontend unit 4/6 liveWalkDryRun: walklib.mjs imported playwright at load (rowwalk/walkvalueinputs tests import it; package not resolvable from app/scripts); now await import in launch(); new test scripts/live_walk/test/walklibImport.test.mjs fails before, passes after
FIXED 4214e0e45 frontend browser 2/4 T-592-UI-01 Monitor header Prompt cache: d3fbdb872 gated the cache read on a loaded session; now gated on no refusal; d16CacheView 6/6 and monitorSession ui tests pass (27/27 together), dist rebuilt, notebooks cmp-identical
STALE python unit 7/10 v210_release_tools_test (5 cases): REQ-1479 (d5a37b422) created_app_guard calls the workspace-client apps lookup in rc_install.py:502/298 but the test's fake client has no .apps; fix is adding apps= to the fake client (no assertion change), needs Opus approval
OPEN python unit 9/10 test_serverless_ci abortmod: passes locally (47/47); CI-image dependent, not reproduced
OPEN python unit 8/10 v162_app_warehouse o06 (models() empty on CI shard only; passes alone locally): suspect shared LLM_ENDPOINT_HEALTH state polluted by an earlier test in the shard; bisect run pending
OPEN checks job (notebook/size/embed/leak): "unpushed commit messages: 1 hit(s)" on the leak scan, not investigated
WAITING 50563027375 github read failed jobs when the run completes (branch merged with dev 84d185847, CI dispatched on scratch/c98_c111ci2fer2)
