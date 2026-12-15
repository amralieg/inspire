# walkmvp2 result
Build under walk: origin/dev 216e52f09 (the 6 rows have code there). App: inspire-c76-walkdev3 on my-adp; its served assets index-CJWa6a3o.js and index-DW2VG1eW.css equal a fresh build of dev 216e52f09. No job of the App service principal was running at the check. Another walk created a Discover run on the same App at 00:22Z, so the App is shared.
Setup done: GRANT READ METADATA ON CATALOG (scratch output catalog) to the App service principal, shown by SHOW GRANTS. Neutral data: tables copied from the Databricks sample bakehouse sales tables (transactions, franchises, customers) into a scratch schema of the same catalog (grants cannot be set on the sample catalog itself); GRANT USE SCHEMA, SELECT, READ METADATA on that schema, shown by SHOW GRANTS.
Why no row is walked: the App had no built MVP (implement/history empty), and the only finished run's source table is empty. Build MVP wizard probe (run 784188803297095) reached step 4 of 4 (How to build, What, Look, Build) with no console error and no 4xx/5xx. A Discover run on the three copied tables is launched through the App (walk run 1098177551468721, journey start phase); rows J01, J02, W01, W02 PASS, W03_data FAIL.
Recon runs: 368023194263035, 891701717700361, 937282293256863. Probe runs: 75334521164022 (syntax error in my probe, fixed), 539596126419909, 784188803297095.
ISSUE (proposed Medium, evidence): POST /api/run/check answered 403 in the Discover wizard data step (W03_data, desktop, walk run 1098177551468721) for a walk service principal that holds SELECT and READ METADATA on the three tables; cause not yet shown.
NEXT when run 1098177551468721 ends: take session id and run id from its results.json; wait for the Discover run; Build MVP on one use case (wizard: Recommended, App with Genie, Create a new App, Next to step 4, Build); wait for the MVP job; then grant the new MVP App's service principal what it needs and run one Genie walk per row at 1440x900 and 1280x800.
REQ-028 BLOCKED no built MVP on the App yet, source run launching (walk run 1098177551468721)
REQ-029 BLOCKED no built MVP on the App yet
REQ-030 BLOCKED no built MVP on the App yet
REQ-043 BLOCKED no built MVP on the App yet
REQ-044 BLOCKED no built MVP on the App yet
REQ-053 BLOCKED no built MVP on the App yet
WAITING 1098177551468721 read its results.json (session id), wait for the Discover job, then Build MVP and walk the six Genie rows
