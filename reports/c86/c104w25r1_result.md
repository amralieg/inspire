# c104w25r1 result (continues c104w25) (REQ-1338, REQ-1373, REQ-1375, REQ-1378, REQ-1383)
Build: dry-run release v1.6.2-rc.9-dry of origin/dev 522a48c5c (leak scan 0 hits, nothing published), assets sha256 88df12999994.
Scratch App: inspire-c98-c104w25 on my-adp, catalog amrali_semunity, workspace folder c98c104w25, settings ~/rcset_c104w25.json.
Install: installer job run 482484991118439 submitted on my-adp (files uploaded and sha256-checked).
Rows (acceptance checks to walk once installed: journey.mjs --phase start W01..W09 incl. W03_data pick and W07_domains, then review phase, at 1440x900 and 1280x800):
REQ-1338 PENDING install
REQ-1373 PENDING install
REQ-1375 PENDING install
REQ-1378 PENDING install
REQ-1383 PENDING install
Created and to clean up (D-33): App inspire-c98-c104w25, installer job/runs, workspace folder /Users/<me>/c98c104w25.
Installer run 482484991118439 on my-adp TERMINATED:SUCCESS (its notebook output is empty; the setup-wizard skip is proven by run 961492683116586 below).
Grants done on my-adp (statements SUCCEEDED): App SP 0aa1957c: USE CATALOG on amrali_semunity; USE SCHEMA, SELECT, READ METADATA on amrali_semunity.fw11_walk_data (5 tables). No active run is owned by that SP (14 active runs checked, creators differ).
Walks submitted against https://inspire-c98-c104w25-7405617889454112.12.azure.databricksapps.com (results folders under /Workspace/Users/<me>/walks): setup-skip 961492683116586 (c104w25r1skip_20261218T200931Z), journey start desktop 41061822045123 (c104w25r1d_20261218T201000Z), journey start laptop 735797735653574 (c104w25r1l_20261218T201029Z), tables customers,orders,products of fw11_walk_data.
WAITING 961492683116586,41061822045123,735797735653574 my-adp when all TERMINATED: export-dir each results folder, read results.json (haiku), write one PASS/FAIL line per REQ-1338/1373/1375/1378/1383 with run ids, served asset hash, screenshots at both viewports, run the review phase if a session id exists, D-33 cleanup (App inspire-c98-c104w25, installer job/runs, folder c98c104w25, walk folders; use owned_cleanup.py), push, DONE
