# walk634 result (REQ-634) - BLOCKED on my-gcp, walks not run

Done this session (my-gcp, D-23 primary; nothing on my-aws or my-uae):
- Built a release from this branch (contains build ad377d236, 30 commits later; npm via the internal proxy), staged it next to the installer in a workspace folder, installed through the workspace installer as a serverless job: install run 3094984668259 TERMINATED SUCCESS. New scratch App inspire-w634-c76 (v1.6.2, RUNNING, ACTIVE). Not one of inspire-c75-walk800w or inspire-w616-c74.
- Granted the App service principal read on the walk-data schema, and the walk identity (the non-admin walk SP) USE CATALOG/BROWSE, then USE SCHEMA/SELECT on the walk-data schema, the Inspire schema, and finally the whole catalog.
- Discover launch walks (journey.mjs --phase start, 4 fw3_walk_data tables): runs 846951187604774, 358456930503928, 957256045567175, all FAIL the same way.

Blocker: the Start page shows a "Permission Required" dialog ("go/inspire reads this with your own access ... amrali_cat_02: 2 items") over the page and GET /api/inspire/value/totals returns 403 for the walk identity, so "Start New Discovery" is never clickable and no Discover session is created. The catalog-wide grants did not clear it. The Inspire schema in this catalog is shared with other installs (views owned by other App service principals), so the missing 2 items are not visible from here; the dialog's Advanced list was not read (no browser session of my own). Not a product-fix candidate yet: unclear whether the walk identity needs a grant on the other Apps' view owners or whether the OBO read path is wrong.

R01 BLOCKED generated App 1440x900: no Discover session, so no MVP; walkgen_build.mjs and walk634_gen.mjs not run.
R02 BLOCKED generated App 1280x800: same.
R03 BLOCKED dashboard 1440x900: same.
R04 BLOCKED dashboard 1280x800: same.
R05 BLOCKED alert exists and is scheduled: same.

Next, for a successor (about 50 min of wall time is needed: Discover 6-10 min, MVP build about 30 min): either install on a catalog of its own (a fresh Inspire schema, so no shared views), or read the 2 items from the dialog's Advanced list (open the App as Amr) and grant them to the walk identity; then run Discover, walkgen_build.mjs, walk634_gen.mjs. Installer recipe that worked: package-for-workspace.sh with npm_config_registry=https://npm-proxy.cloud.databricks.com/, release.py build --app-zip with assets from a matching earlier release, upload the 358 MB assets tar with POST /api/2.0/workspace-files/import-file (workspace import caps at 50 MB), settings file local_files=1.
Not worked on: R01-R05 walks, product fixes.

BLOCKED walk identity gets 403 on the shared Inspire schema of the my-gcp scratch catalog; no Discover session
