# hw14 result (REQ-048, REQ-067, REQ-101, REQ-1111, REQ-133)
Build: dry-run release v1.6.2-rc.9 of origin/dev febd13410 (branch scratch/c98_hw14), assets built through the pypi-proxy (~/inspire_kit), release leak scan 0 hits.
Install: onto the existing App inspire-c98-wb07r5 on my-gcp, catalog c98_wk8_inst, installer run 297601760629880 submitted 16:52Z (still RUNNING at 16:57Z). No App created or deleted; nothing submitted to my-adp or my-uae.
Not yet done: served asset hash vs built hash, the five row walks (walkhw14probe.mjs written to list sessions, builds and money first).
Plan: REQ-048 and REQ-1111 NOT-WALKABLE (no product surface: 30M-row scheduled run excluded by D-NO30M; coordination row), REQ-067, REQ-101, REQ-133 walked if the App holds a built use case.
Install check (hw14r1): installer run 297601760629880 SUCCESS; App inspire-c98-wb07r5 RUNNING on my-gcp, deployment 01f1fbcd64bc17ba9da05c309c308e48 SUCCEEDED; served asset index-DCl4bUAC.js = built bundle index.html asset index-DCl4bUAC.js (probe run 789452802143542); /api/defaults agentVersion v1.6.2-rc.9, envSkipsSetupWizard true.
Probe run 223092691293323 (both viewports, shots in the run folder): /api/defaults, /api/health, /api/inspire/portfolio 200; its 400s came from the probe's own parameterless calls (results, implement/*), not the product. Portfolio: 6 businesses, 36 runs, 352 use cases, mvps_live 8, mvps_failed 14.
REQ-048 NOT-WALKABLE not yet evidenced: pin tests on dev 43462743e not re-run in this session (30M-row scheduled run excluded by D-NO30M).
REQ-067 NOT-WALKED: needs a session with money data; data walk walkhw14data.mjs (added in this branch) submitted for two sessions.
REQ-101 NOT-WALKED: session 8824060580295951081 holds a failed MVP (mvps_failed 1); data walk covers its review page.
REQ-1111 NOT-WALKABLE not yet evidenced (coordination row).
REQ-133 NOT-WALKED: needs a fresh MVP build (long run), not started.
WAITING 221836812751424 my-gcp read the data walk output (results folder /Workspace/Users/amr.ali@databricks.com/walks/hw14r1data_20261219T172438Z, DATA/TEXT lines), judge REQ-067 and REQ-101 rows at both viewports, fix any failure with a fail-first test, then NOT-WALKABLE evidence for REQ-048, REQ-1111, REQ-133
hw14r2 root cause of run 221836812751424 (my-gcp): walker bug, not product. walkhw14data.mjs read implement/* with only session_id (routes need inspire_database, warehouse_id, use_case_id), so every call answered 400 "That use case id is not one go/inspire made", and those self-made 400s were counted against the review page (console=3..6, FAIL). Fixed: page verdict taken before the probes, probes use /api/defaults + /api/inspire/usecases ids. Review pages' own errors unknown until re-walk.
