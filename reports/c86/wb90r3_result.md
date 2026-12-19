# wb90r3 (continues wb90r2) full-build live walk (dev 8233d896f)
Build: dry-run release v1.6.2-rc.9 of origin/dev 8233d896f, installer run 324013189179698 SUCCESS, App inspire-c98-wb90 (my-gcp), install catalog c98_wk8_inst, fixture tables c98_data1410g.fx.{customers,orders,payments,products}.
Created (D-33 cleanup owed): App inspire-c98-wb90, workspace folders c98wb90 and walks_wb90, schemas in c98_wk8_inst made by the installer, jobs the App creates.
REQ-1146 BLOCKED not walked yet (needs Discover session)
REQ-1470 BLOCKED not walked yet (anomaly use case MVP)
REQ-210 BLOCKED not walked yet (vibe rebuild)
REQ-293 BLOCKED not walked yet (money peer-comparison MVP + vibe)
REQ-327 BLOCKED not walked yet (forecast MVP with date filter)
REQ-536 BLOCKED not walked yet (flagged list tiers)
Journey review walk 698897765525377 PASS (M02, R01, R02, R03 at desktop; Discover session 1797683900980526253, 6 use cases, results in walks_wb90/wb90r1_20261219T124153Z).
MVP build starts (mvp.mjs B01-B03, --wait-min 1) submitted on my-gcp: anomaly UC005 run 1037648344898060 (REQ-1470), forecast UC001 run 632548186807368 (REQ-327), Pareto UC003 run 689678978653593 (REQ-293). Their B04 row is expected FAIL (1 min wait); the builds keep going in the App.
MVP build starts B03 PASS (all 3 start rows, runs 1037648344898060 632548186807368 689678978653593 SUCCESS my-gcp). B04 in those runs FAIL by design (1 min wait). Poll walks wb90r3poll1..3 (mvp.mjs --no-start, one per UC) submitted on my-gcp to read the Review row state.
WAITING 1002096323676647 my-gcp when poll runs 1002096323676647, 457694387851535, 938636355303509 end, read B04 in each results.json (walks_wb90/wb90r3poll1..3_*; export one file at a time with 'databricks workspace export <dir>/results.json', never export-dir); if a row reads Open MVP run mvp.mjs --no-start to walk B05/B06 at 1440x900 and 1280x800 and compare numbers with SQL, else (still Building; MVP jobs AI020UC005/UC001/UC003 RUNNING) write WAITING on those job runs; then vibe rebuild (REQ-210, REQ-293); D-33 cleanup owed (App inspire-c98-wb90, folders c98wb90 and walks_wb90, installer schemas in c98_wk8_inst)
