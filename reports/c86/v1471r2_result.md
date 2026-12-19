# v1471 result (REQ-1471)

Premise check: the ledger row REQ-1471 on origin/dev is the serverless CI node/npm gap (no UI). The Copy button and the scrollable GRANT statement box belong to the shared Permission Required dialog (REQ-131, rc13/permission-dialog). The walk below covers that dialog, as the brief's gap describes.

Build: v1.6.2-rc.9 dry-run release of origin/dev 56d14ea0e, built via the proxy kit, settings ~/rcset_v1471.json, profile my-gcp, catalog c98_wk8_inst, scratch App inspire-c98-v1471.
Installer run 1089778902626961 on my-gcp started 14:07Z (assets joined and sha256-checked, files uploaded).

Resources created (D-33, to delete before DONE): scratch App inspire-c98-v1471, installer folder c98v1471, schema(s) the installer makes in c98_wk8_inst.


Run 1089778902626961 (my-gcp) FAILED: root cause infrastructure, 'Workspace has reached the maximum limit of 100 apps' (my-gcp and my-aws both hold 100 apps; no App was created). Not a product failure; resubmitted once on my-uae (98 apps, light profile).
Resubmit: dry-run v1.6.2-rc.9 of origin/dev 56d14ea0e, my-uae, catalog amrali_wwi, scratch App inspire-c98-v1471r1, installer run 1023824996554558 submitted 14:17Z.
Resources to delete (D-33): scratch App inspire-c98-v1471r1, installer folder c98v1471r1 on my-uae, installer folder c98v1471 and any schema it made on my-gcp (check).


v1471r2 (continues v1471r1): installer run 1023824996554558 on my-uae SUCCESS; App inspire-c98-v1471r1 RUNNING, build v1.6.2-rc.9 dry-run of origin/dev 56d14ea0e; no job of the App service principal active before the walk.
Walk: new one-row walk app/scripts/live_walk/walk1471.mjs (raises the Permission Required dialog with 24 GRANT statements via the product's own raisePermissions, wraps navigator.clipboard.writeText, clicks Copy, scrolls the statement box). Serverless runs 902342411992492 and 103205663493420 on my-uae, both SUCCESS. Served entry chunk index-DCl4bUAC.js is in the installed bundle's frontend/dist/assets (asset hash = build).
REQ-1471 PASS 1440x900 build v1.6.2-rc.9/56d14ea0e, https://inspire-c98-v1471r1-3642885996758754.14.azure.databricksapps.com, run 103205663493420: clicked Advanced (open), scrolled [data-permission-box] (scrollHeight 1232 > clientHeight 224, overflow auto, scrolled to 1008), clicked Copy: clipboard text held 24 GRANT SELECT statements naming the App principal and the last table, button read Copied; 0 console errors, 0 page errors, 0 4xx/5xx; shot reports/c86/shots/REQ-1471_1440x900.png
REQ-1471 PASS 1280x800 same build, run and clicks, same numbers; shot reports/c86/shots/REQ-1471_1280x800.png
Scope note: REQ-1471 on dev is the serverless CI node/npm gap (no UI); this walk closes the brief's gap (Copy text, scrollable statement box); node suites stay on GitHub CI under the hold.
Cleanup (D-33), verified by listing: deleted App inspire-c98-v1471r1 (my-uae), installer folder c98v1471r1 (my-uae), walk result folders v1471r2_20261219T142829Z and v1471r2b_20261219T143307Z (my-uae), installer folder c98v1471 (my-gcp). No job, alert, dashboard or Genie space was created. Not deleted: the shared installer schema _inspire in the install catalog on my-uae (not recorded as created by this task, other installs use it); listed for the coordinator.
DONE 4dee511e8
