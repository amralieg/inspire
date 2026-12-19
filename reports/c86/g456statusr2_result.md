# g456statusr2 result (REQ-456-status)

Step 1: origin/dev (cbd61fded) already satisfies the row. Fix 9b350764d (installer grants account users USE CATALOG + USE SCHEMA on the Inspire and data catalogs; a refused GRANT stops the install with the exact GRANT), later 1d875e1d8, 68ccfffbd, b93a05eed. Installer changes since the last live walk build (e00015a42) do not touch the account-users grant code (diff of app/installer has 0 "account users" lines). Code change on this branch: none (src 0/0, tests 0/0).
Tests on dev: app/installer/test test_setup.py, 140 tests OK (local run).
Live proof on record: c104w111r1sr1 (my-uae, installer run 870887964912161 SUCCESS, build e00015a42, ancestor of dev): SHOW GRANTS on install catalog lists "account users" USE CATALOG and USE SCHEMA; SETUP-SKIP, HOME, DISCOVER-START walks PASS at 1440x900 and 1280x800, console 0, 4xx/5xx 0; finished-Discover review walks PASS (c104w111r1sr4, DONE 90138f0a0).
my-gcp install not run: my-gcp holds 100 Apps (the workspace maximum; 58 inspire-c98-*, 23 inspire-live-*, others). Freeing a slot means deleting Apps this session did not create: destructive, skipped, listed in amr-asks for the coordinator. Created by this session: nothing, so D-33 has nothing to delete.

REQ-456-status PASS cbd61fded origin/dev already has the fix; 140 installer tests OK; live walk PASS on my-uae by c104w111r1sr1 (run 870887964912161); fresh my-gcp walk skipped, 100-app quota
DONE cbd61fded
