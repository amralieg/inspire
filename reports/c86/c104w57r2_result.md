# c104w57 (REQ-1170, REQ-1177, REQ-1197)
Source change: none. Lines added/removed: src 0/0, tests 0/0.
Evidence on origin/dev (01c6a9641): REQ-1170 row-filter listing fix (REQ-803) is on dev as 17301a1fa; REQ-1177 and REQ-138 value-totals UNRESOLVED_COLUMN handling is on dev (baselinesOf in app/backend/server.js, test valueTotalsMeasured.test.js); REQ-1197 walk scripts on dev (q1197r7 merge b2fd28e62). Earlier branch commits for the same fixes were skipped as duplicates.
Build: dry-run v1.6.2-rc.9 of dev 01c6a9641, installing on scratch App inspire-c98-c104w57 (my-gcp, install catalog c98_wk8_inst), installer run 554936613917864.
REQ-1170 WAITING not walked yet (first install failed on infra, retry running)
REQ-1177 WAITING not walked yet (first install failed on infra, retry running)
REQ-1197 WAITING not walked yet (first install failed on infra, retry running)
Run 554936613917864 (my-gcp) failed on infrastructure: App compute stayed STARTING for 5 min (installer step_create_app_and_find_sp). Resubmitted once on my-uae, install catalog amrali_wwi (own schema only), scratch App inspire-c98-c104w57r1, run 782747880378908. The failed my-gcp App inspire-c98-c104w57 and its installer jobs still need D-33 cleanup.
c104w57r2: installer run 782747880378908 TERMINATED:SUCCESS on my-uae; App inspire-c98-c104w57r1 (https://inspire-c98-c104w57r1-3642885996758754.14.azure.databricksapps.com) RUNNING/ACTIVE, build v1.6.2-rc.9 of dev 01c6a9641.
Setup wizard skipped PASS: smoke walk run 764858571861961 (walks/c104w57r2smoke_20261218T221245Z), home page loads directly at 1440x900 and 1280x800 (light, dark), 8 cells PASS, 0 console errors, 0 4xx/5xx. Served asset index-BWby2VSo.js equals the built dist asset of the release.
Grants on amrali_wwi (scratch catalog): App SP USE CATALOG, USE SCHEMA, SELECT, READ METADATA; walk identity USE CATALOG, BROWSE, USE SCHEMA, SELECT, READ VOLUME.
Journey start walk (4 tables of amrali_wwi.sales, launches Discover) submitted: run 952394185437915 (walks/c104w57r2j_20261218T221427Z).
