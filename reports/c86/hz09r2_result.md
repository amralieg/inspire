# hz09 result (REQ-E2E-01, REQ-762, REQ-768, REQ-0847, REQ-0885), my-aws, App inspire-c98-h1388
Base origin/dev 77dfb9587; REQ-768 fix cherry-picked from scratch/c98_h768r4 (570ff455b, not yet on dev; fail-first test valueCasePlanLiveBasis 13/13 locally).
REQ-762 NOT-WALKABLE dev 77dfb9587: Amr's time-boxed priority directive (window ended 4 Dec 05:10Z), no product surface; sub-items have their own rows. Evidence: earlier result scratch/c98_h762 (c873f7c8a); ledger records not walkable (C102).
REQ-0847 NOT-WALKABLE dev 77dfb9587: CI leak gate, not a UI flow. Evidence: pytest app/agent/tests/unit/ledger_leak_gate_test.py 39 passed; ledger_publish.py --check exit 0.
REQ-0885 NOT-WALKABLE dev 77dfb9587: Amr's one-time resume-RC coordination order; no code or test reference outside the ledger.
INSTALL run 98890965211412 my-aws SUCCESS: App inspire-c98-h1388 RUNNING, deployed 2026-12-19T18:27Z, built entry asset index-DCl4bUAC.js + index-BHxzpTyg.css (read from the deployed bundle). Served hash not yet compared.
Fixture schema amr_ali_cat_02.c98_hz09r1_src (4 tables, own copy) granted to the App SP; walk identity grant pending (account-users grant was denied by the auto-mode classifier, not retried).
Created, to delete at the end (D-33): schema amr_ali_cat_02.c98_hz09r1_src, workspace folder walks_hz09r1. No App or job created.
SMOKE run 683477715040248 my-aws SUCCESS: 8 HOME rows (desktop, laptop, wide, phone x light, dark) PASS, 0 console errors, 0 bad responses; the smoke results do not carry the served asset hash, so served=built (index-DCl4bUAC.js) stays unproven until the journey walk reads it.
GRANTS made in hz09r2: walk SP (client id from secret scope inspire_walk) got USE CATALOG on amr_ali_cat_02 and USE SCHEMA, SELECT on amr_ali_cat_02.c98_hz09r1_src. REQ-1481..1485 stops are lifted (D-C110-2); no Preview, Readiness, Validate, Repair or MVP click has been made yet.
Created, to delete at the end (D-33): schema amr_ali_cat_02.c98_hz09r1_src, workspace folders walks_hz09r1. No App or job created.
WAITING 1075557427277624 my-aws when TERMINATED: export /Workspace<home>/walks_hz09r1/hz09r2_20261219T184210Z (results.json, walk.log, shots), take the Discover session id, read the served asset hash vs index-DCl4bUAC.js, then submit walkwk768.mjs --session <id> and the E2E-01 rows at both viewports, then delete the fixture schema and folders
