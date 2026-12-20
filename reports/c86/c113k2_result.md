# c113k2 result (REQ-199, REQ-329, REQ-331)
Ancestor checks vs origin/dev: e80ada8d6 (REQ-199, REQ-331) ANCESTOR; 8e71393e0 and 84bc0c25b (REQ-329) ANCESTOR; b21f64de6 (cr329 branch only) NOT an ancestor, not needed (84bc0c25b carries the group_by fix).
GitHub CI (workflow_dispatch, ci.yml, ref scratch/c98_c113k2): run 50579737564, still queued at 3000s (no runner started), no verdict.
REQ-199 BLOCKED no live walk: own install failed, no walk script for the row written. Needs an installed dev build (App inspire-c98-wb72 serves index-CFJoljsY.js per coordinator) and walks/walk_f199.mjs from branch scratch/c98_f199.
REQ-329 BLOCKED no live walk: same; walk app/scripts/live_walk/walk300_408.mjs at 1440x900 and 1280x800 is the owed check.
REQ-331 BLOCKED no live walk: same; walks/walk_f331.mjs from scratch/c98_f331 is the owed check.
Install attempt (my-aws, App inspire-c98-c104w09, v1.6.2-rc.9 dry-run): attempt 1 failed in package-for-workspace.sh: npm ENOTFOUND registry.npmjs.org (fixed with NPM_CONFIG_REGISTRY=https://npm-proxy.cloud.databricks.com/, App zip then built). Attempt 2 failed: release.py: assets/cli/databricks-cli-aarch64.zip does not match its size and sha256 in assets/manifest.json. Nothing was installed or created; no D-33 cleanup.
Not worked: live walks of all three rows.
WAITING 50579737564 github-ci next: read run verdict, then walk REQ-199/329/331 on an App already serving dev (wb72)
