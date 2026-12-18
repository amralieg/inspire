# wk768b result (REQ-768 re-walk after fix768b)
Build: origin/dev 752d4c198 (contains 5d61d783c, merge-base --is-ancestor checked); release v1.6.2-rc.9 from dev with the shared assets tar (sha256 258074546718063c...e5436b0).
App: scratch App inspire-c98-wk768b on my-gcp, https://inspire-c98-wk768b-8259555029405006.gcp.databricksapps.com, installed through the workspace installer (run 538146156436377, SUCCESS). The App did not exist before, so no job of its service principal was running.
INSTALL PASS probe run 339071391061623: served asset index-D7awpZvy.js equals the built frontend/dist index; /api/defaults 200, agentVersion v1.6.2-rc.9, envSkipsSetupWizard true (autoSetup true).
Not walked yet: REQ-768 rows at 1440x900 and 1280x800 (needs the discovery session to finish). Not worked: Medium and below.
Walker note: walkwk768.mjs checks the inputs, not the progress bar or the Edit value button size; those two checks are added when the walk runs.
Created (D-33, delete before DONE): App inspire-c98-wk768b; schemas amrali_cat.c98_wk768b_inst and amrali_cat.c98_wk768b_stage; workspace folders inspire-install-c98-wk768b and walks_wk768b.
JOURNEY PASS run 552016677920484 (SUCCESS): J01, J02, W01..W09, M01 all PASS; discovery session 17975624702354563 launched. Discovery job run 1099363280296679 ("Live walk" started 02:5x, matched by name and time, not confirmed by session id) was RUNNING at 1471s.
REQ-768 BLOCKED not walked: the discovery run has not finished, so there are no use cases to Calculate value on
WAITING 1099363280296679 when the discovery job is TERMINATED SUCCESS: add the progress-bar and Edit value size checks to walkwk768.mjs, run submit_walk.py --profile my-gcp --base /Workspace/Users/<you>/walks_wk768b --app <App URL> walkwk768.mjs wk768b -- --session 17975624702354563 (both viewports), then D-33 cleanup
