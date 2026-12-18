# q1468v: REQ-1468 revoke vs the install catalog in schema mode

Code-path review (dev 3f3ff4b92, revoke from 8de38ad72), live run still to come:
- Schema mode gives the App's principal on the install catalog only USE CATALOG, BROWSE and CREATE SCHEMA (`_schema_mode_access`) plus the read grants and CREATE SCHEMA (`_grant_data_catalogs`), all explicit, and they run before `_revoke_stale_writes`. The revoke names only MODIFY, MANAGE and ALL PRIVILEGES, so none of them is taken back.
- `_new_apps_probe` asks MANAGE only on a non-customer catalog (`_customer_catalog` is true in schema mode and when the catalog is a picked data catalog); it needs USE CATALOG and CREATE SCHEMA, which stay explicit.
- Result schemas are created by the App's principal, so it owns them and shares them as owner; the owner needs no catalog MANAGE. The install schema's own rows are skipped by `_stale_write_revokes`.
- `/api/run/check` (`writeGuardRefusal`) refuses a run while the App holds a write privilege on a source and already skips the install catalog and schema, so it never needs the right the revoke takes away.


q1468vr1: the earlier session never installed (no run id). Staged v1.6.2 (dev 3f3ff4b92 code, contains _revoke_stale_writes) on my-adp, install notebook run 274581207151021 (schema mode amrali_semunity.c98_q1468v_inst, install catalog also picked as data catalog) as scratch App inspire-c98-q1468v.
q1468vr2: install run 274581207151021 on my-adp TERMINATED SUCCESS. App inspire-c98-q1468v RUNNING; its grants on the install catalog (schema mode, install catalog also a picked data catalog): BROWSE, CREATE_SCHEMA, READ_METADATA, READ_VOLUME, SELECT, USE_CATALOG, USE_SCHEMA; no MODIFY, MANAGE or ALL PRIVILEGES, and CREATE_SCHEMA kept.
Discovery walk submitted on my-adp: run 939428923543839 (walk1468.mjs: /api/run/check, /api/run, run end).
(superseded wait) 939428923543839 read by q1468vr3
q1468vr3: walk results.json (run 939428923543839): health PASS, run-check PASS (create_job ok, warehouse_use ok, no refusal from the revoke), run-launch returned 202 "starting" (walker did not poll, FAIL as a walker row, not a product defect).
q1468vr3: two earlier App jobs failed for reasons unrelated to the revoke: 613463545338300 run 224249824124032 "UC Metadata is required" (that run was launched with empty 01_uc_metadata), job 594480553688690 runs 1026673890015377 and 700547685596024 InspireAssetError: pinned asset folder v1.6.2/6eded4fea17b missing (staged v1.6.2 holds other hashes). No permission, MANAGE or MODIFY error in any.
q1468vr3: App launch retry job 1082198631300674 run 719533555059885 (params carry 01_uc_metadata, 2 tables) is RUNNING on my-adp.
q1468vr4: App launch run 719533555059885 (job 1082198631300674, my-adp) TERMINATED SUCCESS with no permission, MANAGE or MODIFY error. Its notebook result: 0 of 6 use cases meet the bar because both selected tables are empty, so no separate result schema was created or shared in this run. NOT demonstrated live: result-schema creation and sharing (CREATE_SCHEMA was still held, so the revoke does not block it).
REQ-1468 SAFE (code path plus live: install 274581207151021, discovery run 719533555059885 on my-adp; App kept CREATE_SCHEMA, USE_CATALOG, BROWSE, SELECT on the install catalog, no MODIFY/MANAGE/ALL PRIVILEGES; no fix needed, no code change). Gap: result-schema share not exercised because the tables were empty.
D-33 cleanup on my-adp: deleted jobs 1082198631300674, 594480553688690, 613463545338300; schema c98_q1468v_inst (force); walk folders walks/q1468vr2_20261218T044412Z, T044607Z, T044801Z, T044939Z; folder c98q1468v; output folder req_1468_revoke_check; App inspire-c98-q1468v delete issued, compute_status DELETING at last check (listed, not retried).
DONE PENDING_SHA
