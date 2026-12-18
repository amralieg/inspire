# wk768b result (REQ-768 re-walk after fix768b)
Build: origin/dev 752d4c198 (contains 5d61d783c, checked with merge-base --is-ancestor); release v1.6.2-rc.9 built from dev with the shared assets tar (sha256 258074546718063c...e5436b0, same as the sibling install). App zip served asset index-D7awpZvy.js.
Install: scratch App inspire-c98-wk768b on my-gcp (App did not exist, so no job of its service principal ran). Installer folder inspire-install-c98-wk768b, installer run 538146156436377 (submitted, still RUNNING at write time). Fixture: schema c98_wk768b_stage (orders 800 rows, customers 150 rows) in the install catalog.
Not worked: the walk itself (needs the install, then a discovery run to finish, then walkwk768.mjs at both viewports); Medium and below.
Created (D-33, to delete before DONE): App inspire-c98-wk768b; schemas c98_wk768b_inst, c98_wk768b_stage; workspace folders inspire-install-c98-wk768b and the walks folder.
REQ-768 BLOCKED not yet walked: install still running
WAITING 538146156436377 when the installer run is SUCCESS: print envSkipsSetupWizard and served asset hash (expect index-D7awpZvy.js), grant the App and walk SP on c98_wk768b_stage, run journey.mjs --phase start --tables on my-gcp, then walkwk768.mjs --session <run> at both viewports
