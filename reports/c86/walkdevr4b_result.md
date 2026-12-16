# walkdevr4b (REQ-C65-006: REQ-595, 627, 630) on dev 311138b66
Build: origin/dev 311138b66 (frontend built, app zip, release files v1.6.2, assets reused from an earlier identical-version build). Workspace: my-uae. Scratch App: inspire-c93-walkdevr4b (not yet created; the installer job creates it).
Install: offline installer job run 862540264273411 (job run page: my-uae, started about 7 min into the budget), catalog inspire_01, warehouse 0ece1cdc84e98661.
No walk rows yet. R01..R03 (REQ-595, 627, 630 at 1440x900 and 1280x800) start after the install finishes and the App URL and asset hash are checked.
Created so far (to delete before DONE, D-33): schema inspire_01.c93_walkdevr4b (with volume rel holding inspire-assets.tar), workspace folder /Workspace/Users/<me>/inspire-install-c93walkdevr4b, the installer's `_inspire` schema in inspire_01 once it exists, App inspire-c93-walkdevr4b, and the walk folder under /Workspace/Users/<me>/walks.
Work folder with scripts: /home/amr.ali/c93/walkdevr4b/it (build.sh, waitrun.sh, submit.json).
WAITING 862540264273411 when it ends SUCCESS: run `python3 app/scripts/live_walk/submit_walk.py --profile my-uae --app <App URL> --base /Workspace/Users/<me>/walks walkc65006.mjs R01 -- ` for 1440x900 and 1280x800, then clean up.
