# c104w111 result (REQ-456-status)

REQ-456-status: on origin/dev already. Installer grants account users USE CATALOG + USE SCHEMA on the Inspire and data catalogs and a refused GRANT stops the install with the exact GRANT (fix 9b350764d; later 1d875e1d8, 68ccfffbd, b93a05eed; tests app/installer/test/test_setup.py account_users). Earlier builder q456statusr2 walked it on another profile at 92c9a45ed (grants PASS, home smoke PASS, no asset-hash check). No code change needed on this branch.
Fixture: schema amrali_wwi.c98_c104w111_src with customers, orders, products, events (4 tables, comments) created on my-gcp.
Build: dry-run release v1.6.2-rc.7 of 7a5a087ae assembling (wheels built via proxy, assets tar ready).
WAITING dryrun-build my-gcp next: install with drive_install.py (INSPIRE_RC_SETTINGS=~/rcset_c104w111.json) then SHOW GRANTS + walk at 1440x900 and 1280x800 with asset-hash check, start Discover on c98_c104w111_src

## c104w111r1 continuation
Root cause of the earlier stall: rc_release.py --assets takes an extracted assets folder, not the build_via_proxy tar; passing the tar failed with "databricks-cli-aarch64.zip does not match its size and sha256" (deterministic, not infra). Fix of the invocation only: extract inspire-assets.tar plus manifest.json into a folder and pass that. No product code change.
REQ-456-status BLOCKED walk not yet run: dry-run release v1.6.2-rc.7 of 1048066 built; first install run 393343675155443 on my-gcp FAILED (infrastructure: App compute still STARTING after 5 min; compute ACTIVE afterwards); resubmitted once on my-gcp as run 775925790180450 (fixture schema amrali_wwi.c98_c104w111_src lives only there).
WAITING 775925790180450 my-gcp when the installer run ends: confirm App inspire-c98-c104w111r1 is deployed and the wizard is skipped, SHOW GRANTS on amrali_wwi for the App service principal, start Discover on schema c98_c104w111_src, walk at 1440x900 and 1280x800 with asset-hash check; settings ~/rcset_c104w111r1.json, release folder ~/c98w/c104w111r1/work/v1.6.2-rc.7 (if the folder is gone, rebuild: extract it/out tar into a folder and pass that folder to rc_release --assets); D-33 cleanup: drop schema c98_c104w111_src and the App

## c104w111r1s continuation
Root cause of run 775925790180450 FAILED: not product code. The installer could not create the App: "Workspace 8259555029405006 has reached the maximum limit of 100 apps" on my-gcp (infrastructure quota). Resubmitting on another profile: my-uae (my-adp has no amrali_wwi; my-uae has it and has 49 apps). Fixture recreated on my-uae: amrali_wwi.c98_c104w111_src (customers 100, products 60, orders 200, events 150 rows, column comments). The old my-gcp fixture schema amrali_wwi.c98_c104w111_src and any my-gcp App are cleaned up at the end (D-33).
Building release again on this Arclet (build_via_proxy, then rc_release --dry-run with extracted assets folder).
