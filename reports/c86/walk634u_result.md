# walk634u result (REQ-634)
Build: dev 662f97788 packaged as v1.6.2 (local release folder: app zip, assets tar with notebook pins regenerated from this commit, manifest, installer), staged in a scratch volume, copied next to the workspace installer, settings local_files=1.
Fixture: 3 neutral tables (customers, products, orders) in a scratch schema of a fixture catalog that is not the install catalog.
Created, to delete at cleanup (D-33, my-gcp): App inspire-c94-walk634u; schema amrali_cat.c94_walk634u_stage (volume rel); schema amrali_cat_02.c94_walk634u_fx (fixture tables); workspace folder /Workspace/Users/<me>/inspire-install-c94walk634u; jobs/runs of the installer and copy (cp run 1050425428423917 done); later: walk SP grants, warehouse grant, Discover/MVP jobs, dashboard, alert, Genie space.

Install (my-gcp): installer run 928465775854387 SUCCESS; App inspire-c94-walk634u RUNNING at https://inspire-c94-walk634u-8259555029405006.gcp.databricksapps.com (app SP 4965acee, CAN_MANAGE on the serverless warehouse granted).
WIZARD PASS /api/defaults (probe run 351385426756200): envSkipsSetupWizard=true, warehouse and inspire database preset, agentVersion v1.6.2.
ASSET HASH PASS served assets/index-B3-WR3Gz.js and index-DW2VG1eW.css = the dev 662f97788 build output.
Walk SP granted USE CATALOG and USE SCHEMA/SELECT on the fixture catalog and schema only.
DISCOVER launched by journey start walk (run 535296636054425, W01-W09 and M01 steps ran): session 1797404194697652655, Discover run 481996355770720 (my-gcp), still running.

IMPL_FIX walkimplement.mjs never ticked the outputs: it looked for aria state on the wrapper [data-output] (it has none), the real checkbox is button [data-output-card] (aria-checked). That is why walk634t had dashboard=false and alert=false. Fix: tickPlan() clicks unchecked enabled cards; START also matches "Change choices and build again" (rebuild after a stopped MVP); --email fills the alert recipient (the step refuses Next without one). node test 5/5 (fails before: tickPlan/START missing).
IMPLEMENT PASS run 166487219712329 (impl4): wizard through 4 steps with App, Dashboard (Create new), Genie and Alert ticked in the UI, "All Good, Build it Now" pressed; Build page shows 1 MVP queued / 1 BUILDING. Earlier runs: impl1 779569368045906 (outputs not ticked, its MVP run 857970194344611 cancelled by me), impl2 229890461882336 and impl3 948024366823583 (script fixes). Shots reports/c86/walk634u_evidence/impl4_shots.
R03 BLOCKED MVP building, no dashboard yet
R04 BLOCKED MVP building, no Genie space yet
R05 BLOCKED MVP building, no alert yet
Not done yet: R03/R04/R05 walks, user-session Genie proof, cleanup.
WAITING MVP-job-run-pending successor: find the go/inspire - MVP - AI042UC001 run on my-gcp (active runs), when it ends read dashboard/alert/Genie urls from the Build page, walk634.mjs --genapp <url> --dash --alert --genie, clean up.
