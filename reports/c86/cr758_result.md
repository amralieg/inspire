REQ-758 NOT-ON-DEV: dev 9e9873b69 only names REQ-758 in a merge message; the ledger row is OPEN and no script or doc created the persona SPs.
REQ-758 PASS script: python3 app/scripts/walk_persona_sps.py PROFILE CATALOG WAREHOUSE_ID [SOURCE_CATALOG...] prints numbered steps and exact databricks CLI commands (one SP per persona: installer, run-starter, app-creator, job-creator; no admin, no ALL PRIVILEGES). Test app/scripts/test/test_walk_persona_sps.py 4/4 pass (new file, red before the script existed); noCompanyNames pass.
REQ-758 NOT-CREATED: the SPs were not created; the four persona definitions are my reading of REQ-597 (install, start a run, create App, create job), so the privilege sets are an assumption for Amr to confirm. NOT-WALKED: no live proof needed (offline script). No Apps, jobs or other assets created.
APP b15001e25
DONE 8bdd4e9e4
