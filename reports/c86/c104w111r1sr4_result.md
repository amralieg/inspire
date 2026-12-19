# c104w111r1sr4 result (REQ-456-status)

REQ-456-status: on origin/dev already. Installer grants account users USE CATALOG + USE SCHEMA on the Inspire and data catalogs and a refused GRANT stops the install with the exact GRANT (fix 9b350764d; later 1d875e1d8, 68ccfffbd, b93a05eed; tests app/installer/test/test_setup.py account_users). Earlier builder q456statusr2 walked it on another profile at 92c9a45ed (grants PASS, home smoke PASS, no asset-hash check). No code change needed on this branch.
Fixture: schema amrali_wwi.c98_c104w111_src with customers, orders, products, events (4 tables, comments) created on my-gcp.
Build: dry-run release v1.6.2-rc.7 of 7a5a087ae assembling (wheels built via proxy, assets tar ready).

## c104w111r1 continuation
Root cause of the earlier stall: rc_release.py --assets takes an extracted assets folder, not the build_via_proxy tar; passing the tar failed with "databricks-cli-aarch64.zip does not match its size and sha256" (deterministic, not infra). Fix of the invocation only: extract inspire-assets.tar plus manifest.json into a folder and pass that. No product code change.
REQ-456-status BLOCKED walk not yet run: dry-run release v1.6.2-rc.7 of 1048066 built; first install run 393343675155443 on my-gcp FAILED (infrastructure: App compute still STARTING after 5 min; compute ACTIVE afterwards); resubmitted once on my-gcp as run 775925790180450 (fixture schema amrali_wwi.c98_c104w111_src lives only there).

## c104w111r1s continuation
Root cause of run 775925790180450 FAILED: not product code. The installer could not create the App: "Workspace 8259555029405006 has reached the maximum limit of 100 apps" on my-gcp (infrastructure quota). Resubmitting on another profile: my-uae (my-adp has no amrali_wwi; my-uae has it and has 49 apps). Fixture recreated on my-uae: amrali_wwi.c98_c104w111_src (customers 100, products 60, orders 200, events 150 rows, column comments). The old my-gcp fixture schema amrali_wwi.c98_c104w111_src and any my-gcp App are cleaned up at the end (D-33).
Building release again on this Arclet (build_via_proxy, then rc_release --dry-run with extracted assets folder).
Build: dry-run release v1.6.2-rc.7-dry from commit e00015a (leak scan 0 hits, nothing published). Fixture on my-uae: amrali_wwi.c98_c104w111_src (4 tables). Installer run 870887964912161 submitted on my-uae (App inspire-c98-c104w111r1s, Inspire Database in amrali_wwi), settings ~/rcset_c104w111r1s.json, release folder ~/c98w/c104w111r1s/it/work/v1.6.2-rc.7-dry.

## c104w111r1sr1 continuation
Root cause of the brief's run 775925790180450 FAILED: my-gcp app-count quota (100 apps), already found by c104w111r1s; its my-uae resubmit, installer run 870887964912161, ended SUCCESS. App inspire-c98-c104w111r1s is deployed (state RUNNING, deployment SUCCEEDED) on my-uae. No product code change on this branch (lines added/removed: src 0/0, tests 0/0).
Walk host: my-uae serverless, App https://inspire-c98-c104w111r1s-3642885996758754.14.azure.databricksapps.com, build v1.6.2-rc.7-dry from e00015a42 (installed bundle served assets index-BWby2VSo.js and index-BHxzpTyg.css; both present in the installed bundle frontend/dist/assets).
Grants note: the install catalog amrali_wwi gave the App service principal only USE CATALOG, BROWSE, CREATE SCHEMA (installer does not grant data reads on the install catalog itself, D-47), so I ran GRANT USE SCHEMA, SELECT, READ METADATA on schema amrali_wwi.c98_c104w111_src to the App service principal (scratch schema, authorised); the W03 Data step then listed all 4 tables as pickable.
REQ-456-status PASS SHOW GRANTS ON CATALOG amrali_wwi on my-uae lists principal "account users" with USE CATALOG and USE SCHEMA (installer-made); SHOW GRANTS on schema c98_c104w111_src lists "account users" USE SCHEMA; installer run 870887964912161 SUCCESS
SETUP-SKIP PASS walk run 921805775607833 (walkSetupSkipped): /api/defaults envSkipsSetupWizard=true, no Setup Wizard text, desktop 1440x900 and laptop 1280x800, console 0, page errors 0, 4xx/5xx 0, shots SETUP-SKIP_desktop.png SETUP-SKIP_laptop.png
HOME smoke PASS walk run 433501595815002 (smoke.mjs): HOME in desktop 1440x900, laptop 1280x800, wide, phone, light and dark, 8 cells all PASS, console 0, page 0, 4xx/5xx 0
DISCOVER-START PASS walk run 204704074842868 (journey --phase start, 4 tables of c98_c104w111_src): J01 J02 W01-W09 PASS at desktop (Discover launched, session 1797647753639454514)
NOT YET: finished Discover run walked at both viewports; D-33 cleanup (drop schema amrali_wwi.c98_c104w111_src on my-uae and on my-gcp, delete App inspire-c98-c104w111r1s, walk result folders under /Workspace/Users/amr.ali@databricks.com/walks/c104w111r1sr1*) waits for it because the App must stay up

## c104w111r1sr2 continuation
Root cause check: brief said run state UNKNOWN (no run failed). App inspire-c98-c104w111r1s on my-uae is RUNNING, deployment SUCCEEDED. The Discover job run 396042974104136 (App service principal, session 1797647753639454514) is still RUNNING at ~14 min, so the finished-run walk cannot start yet. No product code change (lines added/removed: src 0/0, tests 0/0). Rows above stay as recorded; finished-Discover walk and D-33 cleanup are pending.

## c104w111r1sr3 continuation
Discover job run 396042974104136 ended SUCCESS on my-uae. No product code change (lines added/removed: src 0/0, tests 0/0). Finished-Discover walks submitted on my-uae: desktop 1440x900 run 503038311546073 (results folder walks/c104w111r1sr3_20261219T030027Z), laptop 1280x800 run 183405420498305 (folder walks/c104w111r1sr3l_*), both journey.mjs --phase review --session 1797647753639454514.
WAITING 503038311546073,183405420498305 my-uae when both runs end: read their results folders (rows J/W review, console 0, 4xx/5xx 0, asset hash index-BWby2VSo.js), record PASS/FAIL rows, then D-33 cleanup (drop schema amrali_wwi.c98_c104w111_src on my-uae and my-gcp, delete App inspire-c98-c104w111r1s, walk result folders under walks/c104w111r1sr*) and DONE <sha>
