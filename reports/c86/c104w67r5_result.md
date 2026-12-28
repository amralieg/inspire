# c104w67 result (REQ-796, REQ-797, REQ-798, REQ-799, REQ-800)

Code audit on origin/dev f3d5c064c (all five rows already built; no source change needed):
- REQ-796 on dev: 2481819e0 (CatalogGrid.jsx Try again beside Request), test 50fc76a38, accessRequest.test.js.
- REQ-797 on dev: app/frontend/src/components/RequestSteps.jsx (exact steps), permissionDialog.test.mjs.
- REQ-798 on dev: backend/lib/accessRequest.js explorerUrl ends ?activeTab=permissions; pinned by c47pin_req798.test.js (04a18b29b).
- REQ-799 on dev: 2481819e0, row-level Try again in CatalogGrid.jsx.
- REQ-800 on dev: 5d86e23fb scripted lifecycle lane, req800_uninstall_leaves_nothing_test.py.

Fixture: schema amrali_wwi.c98_c104w67_src on my-gcp (customers 100, products 60, orders 200, events 150 rows, column comments).
Build: dry-run v1.6.2-rc.9 of branch head f3d5c064c (leak scan 0 hits). Install: App inspire-c98-c104w67 on my-gcp, in progress.

Lines added/removed: src 0/0, tests 0/0.

Install: installer run 103371029643700 submitted on my-gcp for App inspire-c98-c104w67 (build v1.6.2-rc.9 dry-run of f3d5c064c).
Created so far (D-33 cleanup owed): App inspire-c98-c104w67, schema amrali_wwi.c98_c104w67_src, workspace folder c98c104w67/v1.6.2-rc.9-dry.
Rows 796-800: NOT yet walked (no PASS/FAIL claimed).

Continuation c104w67r1: installer run 103371029643700 failed with "App compute did not reach ACTIVE after 5 minutes (still STARTING)" (infrastructure; compute is ACTIVE now). Resubmitted once on my-gcp (same profile: the fixture schema is there), installer run id will be in the next line.
WAITING installer-resubmit my-gcp read ~/c98w/c104w67r1/it/install2.log for the new run id; when it ends confirm App RUNNING and wizard skipped, start one Discover in the UI on amrali_wwi.c98_c104w67_src (write WAITING with its run id), walk rows 796-800 at 1440x900 and 1280x800, then D-33 cleanup (App, schema, folder) and DONE

Continuation c104w67r2: earlier installer run failed on App compute timeout (infrastructure, 5 min STARTING); the resubmit on my-gcp (run 287322279510821) SUCCEEDED. App inspire-c98-c104w67 RUNNING, compute ACTIVE, https://inspire-c98-c104w67-8259555029405006.gcp.databricksapps.com.
Probe walk run 33251605833541 (my-gcp) SUCCESS: agentVersion v1.6.2-rc.9, envSkipsSetupWizard true (setup wizard skipped), served asset index-BWby2VSo.js, /api/defaults 200.
Rows 796-800: all five already on dev (see audit above); NOT yet walked (no PASS/FAIL claimed). No dedicated walker exists for 796-799; the continuation walks them from the Data step of the journey session.
Created so far (D-33 cleanup owed): App inspire-c98-c104w67, schema amrali_wwi.c98_c104w67_src, workspace folder c98c104w67/v1.6.2-rc.9-dry, walk folders under /Workspace/Users/<me>/walks named c104w67r2_*.
Journey walk (start phase: wizard to Discover launch on the fixture schema) submitted: run 1039692919807389 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w67r2_20261219T004111Z.
WAITING 1039692919807389 my-gcp when it ends: export the results folder, read results.json/walk.log with a Haiku subagent, take the Discover session id, walk rows 796-800 at 1440x900 and 1280x800 (commit each row line and push), then D-33 cleanup (App, schema, folders) and DONE

Continuation c104w67r3: journey run 1039692919807389 (my-gcp) failed at W03_data (journey.mjs:101 guard C93-INSTALL-NOREADGRANT): "the App service principal cannot read amrali_wwi.c98_c104w67_src ... Reinstall with amrali_wwi picked in the installer's data-catalog setting and amrali_wwi not the install catalog". Root cause (configuration, not product): the earlier installs used amrali_wwi as BOTH install catalog and data catalog, so the installer grants no read. Fix: reinstall with install catalog c98_wk8_inst (existing, writable) and the default data-catalog setting (all), so the installer grants the App read on amrali_wwi. No GRANT run by hand.
Reinstall: installer run 184680949902409 submitted on my-gcp (same App inspire-c98-c104w67, same v1.6.2-rc.9-dry build, settings ~/rcset_c104w67r3.json).
Created so far (D-33 cleanup owed): App inspire-c98-c104w67, schema amrali_wwi.c98_c104w67_src, workspace folder c98c104w67/v1.6.2-rc.9-dry, walk folders c104w67r2_*, install schema in c98_wk8_inst (_inspire).
Rows 796-800: NOT yet walked (no PASS/FAIL claimed).
WAITING 184680949902409 my-gcp when it ends: confirm App RUNNING and wizard skipped, re-submit the journey walk (start phase, submit_walk.py --base /Workspace/... c104w67r3 -- --phase start, same journey.mjs as run 1039692919807389) and check W03 passes, then walk rows 796-800 at 1440x900 and 1280x800 (commit each row line and push), then D-33 cleanup (App, schema, folders) and DONE

Continuation c104w67r4: reinstall run 184680949902409 (my-gcp) TERMINATED:SUCCESS; App inspire-c98-c104w67 RUNNING (deployment 01f1fb4aa09a1cf994c40d8edd9b5277, traffic switched). Earlier journey run 1039692919807389 had failed on the missing read grant (configuration, fixed by the reinstall).
Journey walk (start phase, same journey.mjs, 4 fixture tables) re-submitted: run 309892195881751 on my-gcp, results folder /Workspace/Users/amr.ali@databricks.com/walks/c104w67r4_20261219T014659Z.
Created so far (D-33 cleanup owed): App inspire-c98-c104w67, schema amrali_wwi.c98_c104w67_src, install schema in c98_wk8_inst (_inspire), workspace folder c98c104w67/v1.6.2-rc.9-dry, walk folders c104w67r2_*, c104w67r3_*, c104w67r4_*.
Rows 796-800: NOT yet walked (no PASS/FAIL claimed).
WAITING 309892195881751 my-gcp when it ends: export the results folder, read results.json/walk.log with a Haiku subagent, check W03 passes and take the Discover session id, walk rows 796-800 at 1440x900 and 1280x800 (commit each row line and push), then D-33 cleanup (App, schema, folders) and DONE

Continuation c104w67r5: journey run 309892195881751 (my-gcp) FAILED at W03_data, not the earlier App-read-grant failure (J01, J02, W01, W02 PASS). Evidence: walk.log and fail_W03_data_desktop_light.txt: "table not pickable: amrali_wwi.c98_c104w67_src.customers state=person: the walk identity cannot read it (grant it USE SCHEMA and SELECT)". Root cause (configuration, not product): the walk signs in to the App as the test person inspire_test_nonadmin, which has no read on the fixture schema (owner is the builder). The guard is correct; app/scripts/walk/README.md C93-W03-PICK-TIMEOUT says to grant the walk identity USE SCHEMA and SELECT on the fixture schema. The brief forbids running GRANT on the fixture, so none was run. Infrastructure is fine, so no resubmit (the same failure would repeat).
Rows 796-800: BLOCKED (not walked; no PASS/FAIL claimed; all five are on dev per the audit above).
Needed (one step, by a catalog owner): GRANT USE SCHEMA, SELECT ON SCHEMA amrali_wwi.c98_c104w67_src TO `inspire_test_nonadmin` (plus USE CATALOG on amrali_wwi if that identity lacks it), then resubmit the start phase walk with submit_walk.py --base /Workspace/... c104w67r6 -- --phase start.
D-33 cleanup NOT done on purpose so the retry can reuse them: App inspire-c98-c104w67, schema amrali_wwi.c98_c104w67_src, install schema in c98_wk8_inst (_inspire), workspace folder c98c104w67/v1.6.2-rc.9-dry, walk folders c104w67r2_*, r3_*, r4_*. Lines added/removed: src 0/0, tests 0/0.
BLOCKED walk identity inspire_test_nonadmin cannot read amrali_wwi.c98_c104w67_src (W03 table not pickable state=person); needs USE SCHEMA and SELECT granted on that schema, brief forbids running GRANT
