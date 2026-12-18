# wk768 result (REQ-768)
Build: origin/dev 148f51493 (fix768), agent v1.6.2; local frontend build asset index-CR1mopSn.js. Release files built from dev with the workspace-sibling assets tar (public package host blocked, not worked around).
App: inspire-c98-wk768 on my-adp, https://inspire-c98-wk768-7405617889454112.12.azure.databricksapps.com, installed through the workspace installer (run 566028352567399, SUCCESS). No App or SP jobs existed before install (App was new).
Proofs: probe run 869492084792707: served asset index-CR1mopSn.js equals the local build; /api/defaults 200, agentVersion v1.6.2, envSkipsSetupWizard true (autoSetup true).
Journey start run 868664196151698 (W01..W09, M01 all PASS), discovery session 1797531602358824650, discovery job run 825636517971880 (RUNNING at write time).
Walker: app/scripts/live_walk/walkwk768.mjs (Calculate value, Accept and save, Edit value, reads the formula inputs).

REQ-768 1440x900 BLOCKED not walked yet: discovery still running
REQ-768 1280x800 BLOCKED not walked yet: discovery still running
Cleanup pending (D-33): App inspire-c98-wk768, workspace folders inspire-install-c98-wk768 and walks_wk768, schemas amrali_semunity.c98_wk768_stage (volume) and slim4.c98_wk768_fx; installer schema amrali_semunity.c98_wk768_inst needs a destructive step (listed for Amr).
Not worked: Medium and below.
WAITING 825636517971880 when SUCCESS submit: python3 submit_walk.py --profile my-adp --app <App URL> --base /Workspace/Users/amr.ali@databricks.com/walks_wk768 walkwk768.mjs wk768w -- --session 1797531602358824650 ; then record rows and clean up
WAITING 179532784231053 when SUCCESS read results in /Workspace/Users/amr.ali@databricks.com/walks_wk768/wk768w_20261218T015112Z (my-adp), record rows, clean up
