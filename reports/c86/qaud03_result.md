# qaud03 result (REQ-AUD-03)

REQ-AUD-03 ALREADY-ON-DEV 641e9a3d6 (table-pick fix), 0289c7e85 (SEC-01 W1-W8), b06b26d5a (walkaud03.mjs + fixture test); ledger row flipped to DEV by d81b149f8 on origin/dev 92c9a45ed. Earlier builder result on branch scratch/c98_craud03 (0e39ff44f). Earlier live walks recorded in the ledger: REQ-1407 (8/8 PASS), REQ-1442 (PASS both viewports); not re-verified here. No code change needed.
Live proof (step 3): scratch build v1.6.2-rc.9-dry of origin/dev 92c9a45ed built on the worker, install submitted on my-adp as scratch App inspire-c98-qaud03, installer run 487763033653801.
Created so far (D-33, delete before DONE): App inspire-c98-qaud03 (after install), workspace folder inspire-install-c98-qaud03 on my-adp. No jobs, alerts, dashboards or Genie spaces yet.
Resume notes: walk script app/scripts/live_walk/walkaud03.mjs via submit_walk.py (--base /Workspace/..., '--' before the walk args); settings JSON and venv with databricks-sdk are local to the worker and may be gone, rebuild per the kit README if so.
WAITING 487763033653801 my-adp when the installer run is SUCCESS, read the App URL and asset hash, submit walkaud03.mjs at 1440x900 and 1280x800, then clean up the App and folder
