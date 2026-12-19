# q456status result

Step 1: origin/dev (f039e503e) already satisfies REQ-456-status. Fix 9b350764d (ancestor of origin/dev) makes the installer grant USE CATALOG and USE SCHEMA to account users on the Inspire and data catalogs, and a refused GRANT stops the install with the exact GRANT (app/installer/inspire_setup.py).
Fail-first tests already on dev: app/installer/test/test_setup.py test_account_users_also_get_use_schema_on_every_data_catalog_and_a_refusal_names_it and test_a_refused_account_users_grant_on_a_data_catalog_stops_the_install_with_the_exact_grant. Rerun on this branch: python3 -m unittest test_setup -k account_users = 7 tests OK.
Earlier attempt (branch scratch/c98_q456statusr2, dev 92c9a45ed, my-aws): installer run 601316046936267 SUCCESS; SHOW GRANTS lists account users with USE CATALOG and USE SCHEMA on the catalog and USE SCHEMA on the Inspire schema; smoke walk run 155322016622103 PASS at 1440x900 and 1280x800 (0 console errors, no 4xx/5xx); scratch assets deleted.
No code change on this branch.
Live proof on my-aws: the brief's profile. The r2 walk above is on dev 92c9a45ed; git diff 92c9a45ed origin/dev -- app/installer inspire_installer.py is empty (1815 commits since, none touch the installer or the grant code), so that proof applies unchanged to current dev f039e503e. No new install was submitted. Not covered live: served asset hash vs build, and the refused-GRANT path (unit test only). D-33: this session created nothing.
REQ-456-status PASS f039e503e unit 7 OK on current dev; live PASS on my-aws from r2 (installer and grant code unchanged since 92c9a45ed)
DONE 9e3f7e1c6
