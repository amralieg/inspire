# wb90r4 (continues wb90r3) full-build live walk (dev 8233d896f)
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
Poll runs 1002096323676647 (anomaly UC005), 457694387851535 (forecast UC001), 938636355303509 (Pareto UC003) SUCCESS on my-gcp; B04 reads FAIL in all three (cause: MVP cell "Building…", session 1797683900980526253, no console errors, no 4xx/5xx), so B05/B06 were not walkable yet. MVP jobs still RUNNING at 13:25Z: AI020UC005 run 1046592029720806, AI020UC001 run 89665747941296, AI020UC003 run 495651400508191.
WAITING 1046592029720806 my-gcp when MVP jobs 1046592029720806, 89665747941296, 495651400508191 end, rerun the three mvp.mjs --no-start polls (submit_walk.py --base /Workspace/Users/amr.ali@databricks.com/walks_wb90 ... wb90r5 -- --no-start) and if B04 reads Open MVP walk B05/B06 at 1440x900 and 1280x800 against SQL; then vibe rebuild (REQ-210, REQ-293); D-33 cleanup owed (App inspire-c98-wb90, folders c98wb90 and walks_wb90, installer schemas in c98_wk8_inst)
