# wk47r3 result (REQ-118, REQ-133, REQ-152, REQ-179, REQ-197)
Build: dry-run v1.6.2-rc.6 from dev f8b593a7869c51bdd8eed67b8f7634e6e746d916 (includes febd13410), staged in ~/c98w/wk47/work/v1.6.2-rc.6/release on Arclet inspire-w12 (not persisted); settings ~/rcset_wk47.json (profile my-gcp, App inspire-c98-c104w20r2, catalog amrali_wwi, folder c98wk47).
Build recipe that worked: build_via_proxy.py -> it/out; tar -xf out/inspire-assets.tar -C it/assets; rc_release.py v1.6.2-rc.6 . . --assets it/assets --dry-run (from repo root; tag must be single digits); cp -r work/v1.6.2-rc.6-dry work/v1.6.2-rc.6; drive_install.py repo v1.6.2-rc.6 inspire-c98-c104w20r2.
Installer job: run 581009997881744 on my-gcp, submitted 20:24Z.
Next: confirm run SUCCESS, databricks apps get inspire-c98-c104w20r2 RUNNING, record served asset hash vs built hash, then Discover on fixture tables (journey.mjs --phase start), MVP build, walk 5 rows at both viewports.
REQ-118 NOT-STARTED
REQ-133 NOT-STARTED
REQ-152 NOT-STARTED
REQ-179 NOT-STARTED
REQ-197 NOT-STARTED
Installer run 581009997881744 my-gcp SUCCESS; App inspire-c98-c104w20r2 RUNNING (deployment 01f1fbea90c5188f9980c0db44929514 SUCCEEDED, 1 instance), https://inspire-c98-c104w20r2-8259555029405006.gcp.databricksapps.com. Served-hash comparison happens inside the walk (wk47 build folder was lost with its Arclet). App SP granted USE CATALOG amrali_wwi and SELECT on amrali_wwi.c98_c104w109r1_src.
Discover start walk submitted: run 670813485803634 my-gcp, results /Workspace/Users/amr.ali@databricks.com/c98wk47r1/wk47r1_20261219T203410Z, tables customers,events,orders,products.
Discover start walk (run 670813485803634 my-gcp, results /Workspace/Users/amr.ali@databricks.com/c98wk47r1/wk47r1_20261219T203410Z): 13/13 rows PASS (J01..M01), 0 console/page errors, 0 4xx/5xx, desktop viewport only; served assets index-LnQVPQbl.js, index-BHxzpTyg.css, ImplementWizard-DhFHSPka.css (compare to built hash in the MVP walk). W09 launched MVP build run 308458194827442 on my-gcp.
REQ-118 NOT-STARTED
REQ-133 NOT-STARTED
REQ-152 NOT-STARTED
REQ-179 NOT-STARTED
REQ-197 NOT-STARTED
wk47r3 20:46Z: brief said all runs succeeded, but the MVP build run 308458194827442 (my-gcp, W09 of the Discover walk) is still RUNNING (8 min in, task inspire_notebook); App inspire-c98-c104w20r2 RUNNING. Not waiting on it (REQ-1088).
WAITING 308458194827442 my-gcp when TERMINATED, read its result and the App page, then walk the 5 rows (REQ-118 REQ-133 REQ-152 REQ-179 REQ-197) at 1440x900 and 1280x800 with served hash = build (built hash: rebuild or read from the release folder; the wk47 build folder was lost)
wk47r4 (builder start): run 308458194827442 is the Discover run of session 1797712663514867650 (TERMINATED:SUCCESS my-gcp), not an MVP build; no MVP build was started. App inspire-c98-c104w20r2 RUNNING. Read-only Review walk wk47r4rev submitted on my-gcp (base /Workspace/Users/amr.ali@databricks.com/c98wk47r4).
REQ-118 NOT-STARTED
REQ-133 NOT-STARTED
REQ-152 NOT-STARTED
REQ-179 NOT-STARTED
REQ-197 NOT-STARTED
WAITING 461539062403835 my-gcp when TERMINATED, export results from /Workspace/Users/amr.ali@databricks.com/c98wk47r4/wk47r4rev_20261219T205324Z (read-only Review walk of session 1797712663514867650), then submit mvp.mjs --session 1797712663514867650 (desktop then laptop) only if the Build MVP wizard offers an existing App (never create one), compare served hash to build, walk REQ-118 REQ-133 REQ-152 REQ-197 (REQ-179 expected NOT-WALKABLE)
