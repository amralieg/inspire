# g232: REQ-232 (High issue)
REQ-232 PASS cbd61fded origin/dev already satisfies the row: settings writes use the App identity (935f434c7) and per-user publish grants SELECT+MODIFY on the Settings companion table only (_implement_app_write_grants); pinned by 3d0a74a2c (v164_settings_decisions_test.py::test_a_per_user_app_service_principal_gets_read_and_modify_on_its_settings_table_only), re-run on this branch: 2 passed. Prior installed-build check c104w02sr2 (4760e2994): rc2_p55_save_grants_test + v150_app_owners_access_test 24 passed.
REQ-232 NOT-WALKABLE: Save lives in a built per-user MVP App (needs a full discovery+MVP build plus per-user publish); the passing pinned test is the proof. No code change, no assets created (D-33: nothing to delete).
Note: the ledger row (line 444) still says BUILDING; the coordinator can mark it closed citing cbd61fded.
DONE cbd61fded
