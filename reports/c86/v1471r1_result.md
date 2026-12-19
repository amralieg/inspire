# v1471 result (REQ-1471)

Premise check: the ledger row REQ-1471 on origin/dev is the serverless CI node/npm gap (no UI). The Copy button and the scrollable GRANT statement box belong to the shared Permission Required dialog (REQ-131, rc13/permission-dialog). The walk below covers that dialog, as the brief's gap describes.

Build: v1.6.2-rc.9 dry-run release of origin/dev 56d14ea0e, built via the proxy kit, settings ~/rcset_v1471.json, profile my-gcp, catalog c98_wk8_inst, scratch App inspire-c98-v1471.
Installer run 1089778902626961 on my-gcp started 14:07Z (assets joined and sha256-checked, files uploaded).

Resources created (D-33, to delete before DONE): scratch App inspire-c98-v1471, installer folder c98v1471, schema(s) the installer makes in c98_wk8_inst.


Run 1089778902626961 (my-gcp) FAILED: root cause infrastructure, 'Workspace has reached the maximum limit of 100 apps' (my-gcp and my-aws both hold 100 apps; no App was created). Not a product failure; resubmitted once on my-uae (98 apps, light profile).
Resubmit: dry-run v1.6.2-rc.9 of origin/dev 56d14ea0e, my-uae, catalog amrali_wwi, scratch App inspire-c98-v1471r1, installer run 1023824996554558 submitted 14:17Z.
Resources to delete (D-33): scratch App inspire-c98-v1471r1, installer folder c98v1471r1 on my-uae, installer folder c98v1471 and any schema it made on my-gcp (check).

WAITING 1023824996554558 my-uae when SUCCESS: read the App URL from the run, confirm no job of the App service principal runs, walk the permission dialog (Copy clipboard text, scrollable statement box) at 1440x900 and 1280x800 with shots in reports/c86/shots/REQ-1471_<viewport>.png, then delete the App
