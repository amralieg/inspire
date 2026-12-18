# c104w20r2s result (REQ-118, REQ-1180, REQ-1184, REQ-1189, REQ-1198)
Continues c104w20r1 (BLOCKED, no prior r2 branch existed). Build: dry-run v1.6.2-rc.9 of origin/dev 01c6a9641 (assets 209 files). Scratch App inspire-c98-c104w20r2s on my-gcp, catalog for install c98_wk8_inst, data catalog for Discover amrali_wwi (no catalog created, no GRANT run).
Installer run 1120091618041211 submitted 21:50Z on my-gcp, RUNNING.
Created so far (D-33 cleanup due): App inspire-c98-c104w20r2s (once installed), installer schema in c98_wk8_inst.
WAITING 1120091618041211 my-gcp when the run is SUCCESS: read App URL from install.log or `databricks apps get inspire-c98-c104w20r2s`, prove setup skipped (setup probe walk via submit_walk.py), start a Discover run on amrali_wwi with journey.mjs --phase start, then WAITING on that run
