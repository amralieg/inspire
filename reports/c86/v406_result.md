REQ-406 v406 progress (branch scratch/c98_v406 from origin/dev cbd61fded; walk script app/scripts/live_walk/walk406.mjs, commit 6ba0f5581)
- Build: v1.6.2-rc.9 dry-run release of dev cbd61fded (leak scan 0 hits), built with ~/inspire_kit.
- my-gcp install failed: "Workspace has reached the maximum limit of 100 apps" (run 720809165050984); fell back to my-aws as the brief allows.
- my-aws install: installer run 668935244263314, App inspire-c98-v406, workspace folder c98v406 (my-aws) and c98v406 (my-gcp, upload only), catalog amr_ali_cat.
- Next: when the installer run is SUCCESS, read the App URL and service principal from the installer output, then submit walk406.mjs (--schema <catalog.schema the App SP cannot read> --app-sp <SP client id>) on my-aws, export shots as reports/c86/shots/REQ-406_<viewport>.png, record the REQ-406 line, then D-33 delete (App inspire-c98-v406, folders, schema).
WAITING 668935244263314 my-aws read the App URL and SP from the installer run output, submit walk406.mjs with submit_walk.py (--base /Workspace/Users/amr.ali@databricks.com/c98v406/walks), then record the REQ-406 row
