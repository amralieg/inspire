# c104w111 result (REQ-456-status)

REQ-456-status: on origin/dev already. Installer grants account users USE CATALOG + USE SCHEMA on the Inspire and data catalogs and a refused GRANT stops the install with the exact GRANT (fix 9b350764d; later 1d875e1d8, 68ccfffbd, b93a05eed; tests app/installer/test/test_setup.py account_users). Earlier builder q456statusr2 walked it on another profile at 92c9a45ed (grants PASS, home smoke PASS, no asset-hash check). No code change needed on this branch.
Fixture: schema amrali_wwi.c98_c104w111_src with customers, orders, products, events (4 tables, comments) created on my-gcp.
Build: dry-run release v1.6.2-rc.7 of 7a5a087ae assembling (wheels built via proxy, assets tar ready).
WAITING dryrun-build my-gcp next: install with drive_install.py (INSPIRE_RC_SETTINGS=~/rcset_c104w111.json) then SHOW GRANTS + walk at 1440x900 and 1280x800 with asset-hash check, start Discover on c98_c104w111_src
