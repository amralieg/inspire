# c104w11r2 (REQ-587, REQ-589, REQ-593, REQ-596, REQ-597) live walk
Build: dry-run v1.6.2-rc.1 of origin/dev c0272a6931ab9f523f31833ae3517b33f040ab49 (leak scan 0 hits, nothing published). Profile my-gcp, scratch App inspire-c98-c104w11 https://inspire-c98-c104w11-8259555029405006.gcp.databricksapps.com, catalog amrali_semunity (existing, none created).
First installer 867297996517058 INTERNAL_ERROR (infrastructure: App compute still STARTING after 5 min). Retry installer run 333760983336468 TERMINATED SUCCESS (my-gcp).
Walk runs by r1 on my-gcp: setup-skip (served assets index-BWby2VSo.js, index-BHxzpTyg.css), walk577 laptop 164139176535162 SUCCESS, walk577 desktop 81581391169024 SUCCESS (its results.json was overwritten by the laptop run: same folder), walk596open 804426442613716 SUCCESS.
SETUP-SKIP PASS wizard not shown, 1440x900 and 1280x800, console 0, page errors 0, 4xx/5xx 0, assets index-BWby2VSo.js / index-BHxzpTyg.css (walkSetupSkipped.mjs)
REQ-587 PASS(1280x800) laptop S01-S05 PASS: Start New Discovery button, runs list, wizard opens, path choices, Data step find/choose; walk run 164139176535162; 1440x900 re-run 118212296281869 pending
REQ-589 PASS(1280x800) same walk577 rows (demo run in list, wizard opens); 1440x900 pending run 118212296281869
REQ-596 PASS both viewports: opening Start + wizard step 1 makes no preflight/capability request and no Permission Required dialog; run 804426442613716, console 0, 4xx/5xx 0, shots REQ-596_open_desktop.png REQ-596_open_laptop.png
WAITING 118212296281869 my-gcp read walk577 desktop results (export /Workspace/Users/amr.ali@databricks.com/walks_c104w11r2/w577d_20261218T202155Z), then 593 refusal run, 597, D-33 cleanup (App inspire-c98-c104w11, schema amrali_wwi.c104w11r2_scr)
