# xreq456status (REQ-456-status)
Step 1: origin/dev 3814bbfd0 already satisfies the row. The fix (FX-31, 9b350764d) grants account users USE CATALOG + USE SCHEMA on the Inspire and data catalogs and a refusal stops the install with the exact GRANT.
Tests on dev: python3 -m unittest discover -s test -p test_setup.py -k account_users (from app/installer) = 7 tests OK, incl. test_account_users_also_get_use_schema_on_every_data_catalog_and_a_refusal_names_it and test_a_refused_account_users_grant_on_a_data_catalog_stops_the_install_with_the_exact_grant.
Live proof (earlier, scratch/c98_q456statusr2 on dev 92c9a45ed, my-aws): installer run 601316046936267 SUCCESS; SHOW GRANTS lists account users with USE CATALOG and USE SCHEMA; smoke walk run 155322016622103 PASS at 1440x900 and 1280x800 (0 console errors, no 4xx/5xx). Since 92c9a45ed, git diff on app/installer touches only inspire_setup.py/test_setup.py (deploy/compute waits, REQ-1468 revoke); grep of that diff for "account users|USE SCHEMA|USE CATALOG" is empty, so the grant code is unchanged.
Not re-walked live this session: no new install submitted (proof applies unchanged); refused-GRANT path is unit-test only.
Lines added/removed: src 0/0, tests 0/0. D-33: this session created no App, job, or dashboard.
REQ-456-status PASS 3814bbfd0 unit 7 OK on current dev; live PASS on my-aws (grant code unchanged since 92c9a45ed)
DONE 0e4a00e47
