# g456status result (REQ-456-status)

Step 1: origin/dev (032ed6416) already satisfies the row. Fix 9b350764d (installer grants account users USE CATALOG + USE SCHEMA on the Inspire and data catalogs; a refused GRANT stops the install with the exact GRANT), later 1d875e1d8, 68ccfffbd, b93a05eed. No commit since the last live walk touches the grant code (d21425490 and 0aebbf96f touch the installer but not grants). No code change on this branch (lines added/removed: src 0/0, tests 0/0).
Tests on dev: app/installer/test/test_setup.py -k account_users -k use_catalog: 7 tests OK (run locally from app/installer/test).
Live proof already on record: builder c104w111r1sr1 (my-uae, installer run 870887964912161 SUCCESS, build from e00015a42, an ancestor of dev): SHOW GRANTS on the install catalog lists "account users" USE CATALOG and USE SCHEMA (installer-made); schema-level SHOW GRANTS lists account users USE SCHEMA; SETUP-SKIP, HOME smoke and DISCOVER-START walks PASS at 1440x900 and 1280x800 with console 0 and 4xx/5xx 0; finished-Discover review walks PASS (c104w111r1sr4, DONE 90138f0a0). Its cleanup (D-33) is recorded done.
Fresh my-gcp install not run: my-gcp still holds 100 Apps (workspace maximum, same cause as run 775925790180450 FAILED); deleting Apps I do not own is destructive and skipped. Nothing created by this session, so nothing to delete.
Ledger row 749 still says OPEN: the coordinator can close it on the evidence above.

REQ-456-status PASS 032ed6416 origin/dev already has the fix; unit tests OK; live walk PASS on my-uae by c104w111r1sr1 (run 870887964912161); my-gcp install blocked by 100-app quota
DONE 032ed6416
