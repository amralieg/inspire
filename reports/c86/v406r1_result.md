REQ-406 v406 progress (branch scratch/c98_v406 from origin/dev cbd61fded; walk script app/scripts/live_walk/walk406.mjs, commit 6ba0f5581)
- Build: v1.6.2-rc.9 dry-run release of dev cbd61fded (leak scan 0 hits), built with ~/inspire_kit.
- my-gcp install failed: "Workspace has reached the maximum limit of 100 apps" (run 720809165050984); fell back to my-aws as the brief allows.
- my-aws install: installer run 668935244263314, App inspire-c98-v406, workspace folder c98v406 (my-aws) and c98v406 (my-gcp, upload only), catalog amr_ali_cat.
- Next: when the installer run is SUCCESS, read the App URL and service principal from the installer output, then submit walk406.mjs (--schema <catalog.schema the App SP cannot read> --app-sp <SP client id>) on my-aws, export shots as reports/c86/shots/REQ-406_<viewport>.png, record the REQ-406 line, then D-33 delete (App inspire-c98-v406, folders, schema).
- v406r1: installer run 668935244263314 SUCCESS on my-aws; App inspire-c98-v406 https://inspire-c98-v406-7474654331476930.aws.databricksapps.com, SP a38c4805-0f4e-4d17-8acc-3ba8ed41ecc1; no-access schema amr_ali_cat._c98_v406_noaccess (to delete, D-33).
- Walk submitted: run 173462226495518 on my-aws, results /Workspace/Users/amr.ali@databricks.com/c98v406/walks/v406r1_20261219T132558Z.
WAITING 173462226495518 my-aws read walk results, export shots to reports/c86/shots/REQ-406_<viewport>.png, record the REQ-406 row, then D-33 delete (App inspire-c98-v406, folders c98v406, schema amr_ali_cat._c98_v406_noaccess)
