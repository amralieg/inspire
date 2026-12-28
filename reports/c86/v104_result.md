# v104 REQ-104 live walk (Build next; gap: permission dialog Copy clipboard text and scrollable statement box)
Read: the dialog (app/frontend/src/components/PermissionRequired.jsx) has a Copy button (copies only the GRANT statements, each ending ';') and a statement box (data-permission-box, max-h-56 overflow-y-auto). The earlier walks never opened Advanced or clicked Copy.
Added app/scripts/live_walk/walk104gap.mjs (commit e341348d1): Build Now with the App SP lacking READ METADATA raises the dialog; it opens Advanced, checks the box scrolls and stays inside the viewport, clicks Copy, reads the clipboard and compares with the statements shown.
Build: dry-run v1.6.2-rc.7 of origin/dev 56d14ea0e (0 leak hits), scratch App inspire-c98-v104, catalog amrali_cat_02, folder c98v104, profile my-gcp.
Installer run 991557013829416 on my-gcp submitted 14:11Z.
D-33 to delete at the end: App inspire-c98-v104, installer run, workspace folder c98v104, discovery/build jobs the walk creates.
Not worked on yet: the walk fixture (a discovered session with an unbuilt sibling; needs a discovery run on the new App).
WAITING 991557013829416 my-gcp when SUCCESS: check App inspire-c98-v104 RUNNING, grant the walk identity and App SP on a source schema, run discovery for a multi-use-case session, then submit walk104.mjs and walk104gap.mjs (gap first, without the READ METADATA grant)
