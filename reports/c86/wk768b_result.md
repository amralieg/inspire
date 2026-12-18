# wk768b result (REQ-768 re-walk after fix768b)
Build: origin/dev 752d4c198 (contains 5d61d783c, merge-base --is-ancestor checked); release v1.6.2-rc.9 from dev with the shared assets tar (sha256 258074546718063c...e5436b0).
App: scratch App inspire-c98-wk768b on my-gcp, https://inspire-c98-wk768b-8259555029405006.gcp.databricksapps.com, installed through the workspace installer (run 538146156436377, SUCCESS). The App did not exist before, so no job of its service principal was running.
INSTALL PASS probe run 339071391061623: served asset index-D7awpZvy.js equals the built frontend/dist index; /api/defaults 200, agentVersion v1.6.2-rc.9, envSkipsSetupWizard true (autoSetup true).
JOURNEY start run 552016677920484 (tables orders 800 rows, customers 150 rows in the stage schema, SELECT granted to the App and walk service principals): J01, J02, W01..W08 PASS so far; Discover launch (W09) in flight at write time. A first probe submit (run 109065965009389) FAILED because probewk768.mjs was not in my tree; resubmitted, no effect on the App.
Not walked yet: REQ-768 rows at 1440x900 and 1280x800 (needs the discovery session to finish). Not worked: Medium and below.
Walker note: walkwk768.mjs checks the inputs, not the progress bar or the Edit value button size; those two checks are added when the walk runs.
Created (D-33, delete before DONE): App inspire-c98-wk768b; schemas amrali_cat.c98_wk768b_inst and amrali_cat.c98_wk768b_stage; workspace folders inspire-install-c98-wk768b and walks_wk768b.
REQ-768 BLOCKED not yet walked: discovery run not finished
WAITING 552016677920484 read its session id from results.json meta.session, wait for the discovery job to finish, then run walkwk768.mjs --session <id> at both viewports (submit_walk.py ... walkwk768.mjs wk768b -- --session <id>), then clean up per D-33
