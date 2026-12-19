# q456status result

Step 1: origin/dev (f039e503e) already satisfies REQ-456-status. Fix 9b350764d (ancestor of origin/dev) makes the installer grant USE CATALOG and USE SCHEMA to account users on the Inspire and data catalogs, and a refused GRANT stops the install with the exact GRANT (app/installer/inspire_setup.py).
Fail-first tests already on dev: app/installer/test/test_setup.py test_account_users_also_get_use_schema_on_every_data_catalog_and_a_refusal_names_it and test_a_refused_account_users_grant_on_a_data_catalog_stops_the_install_with_the_exact_grant. Rerun on this branch: python3 -m unittest test_setup -k account_users = 7 tests OK.
Earlier attempt (branch scratch/c98_q456statusr2, dev 92c9a45ed, my-aws): installer run 601316046936267 SUCCESS; SHOW GRANTS lists account users with USE CATALOG and USE SCHEMA on the catalog and USE SCHEMA on the Inspire schema; smoke walk run 155322016622103 PASS at 1440x900 and 1280x800 (0 console errors, no 4xx/5xx); scratch assets deleted.
Not re-walked: no new install on my-gcp in this session. The live proof is the r2 walk on an earlier dev build, not on f039e503e. The refusal path is covered by the unit test only. Created nothing, so D-33 has nothing to delete.
No code change on this branch.
REQ-456-status PASS f039e503e unit 7 OK on current dev; live PASS cited from r2 (my-aws, dev 92c9a45ed), not re-run on my-gcp
DONE 48051fd95
