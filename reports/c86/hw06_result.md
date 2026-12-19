# hw06 (REQ-1378, REQ-1383)

Branch scratch/c98_hw06 from origin/dev febd13410. Dry-run release v1.6.2-rc.9-dry built (app sha 7b1f8cc274e5 zip, assets sha256 7a61d4be...), installer run 65410110001786 on my-gcp targeting App inspire-c98-h479 (installer submitted 16:52:25Z, still RUNNING at 16:57Z).
Fixture schema amrali_wwi.c98_hw06_src (customers, events, orders, products); App SP granted USE CATALOG on amrali_wwi and USE SCHEMA, SELECT, READ_METADATA on the schema.
Walk script for REQ-1378 added: app/scripts/live_walk/walkhw06_1378.mjs (needs --session of a finished run; REQ-1383 uses journey.mjs --phase start, row W07_domains).
No row walked yet. Created so far (D-33 cleanup): fixture schema amrali_wwi.c98_hw06_src (drop before DONE); no Apps, jobs, alerts, dashboards or Genie spaces.
Next: when run 65410110001786 is SUCCESS, confirm databricks apps get RUNNING, compare served asset hash to the build, submit the walks on my-gcp.
WAITING 65410110001786 my-gcp when SUCCESS: apps get inspire-c98-h479 RUNNING, record served asset hash vs build, then submit journey.mjs start (REQ-1383) and walkhw06_1378.mjs (REQ-1378) via submit_walk.py
