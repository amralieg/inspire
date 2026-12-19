# h232: REQ-232 (Settings Save 403 on a per-user MVP App)
REQ-232 NOT-WALKABLE 32288d39c already satisfied on origin/dev: 935f434c7 (settings writes use the App identity) and publish grants SELECT+MODIFY on the Settings companion table only (_implement_app_owned_writes / _implement_app_write_grants, app/agent/agent/inspire_lib.py). Fail-first guard on dev: 3d0a74a2c test_a_per_user_app_service_principal_gets_read_and_modify_on_its_settings_table_only (app/agent/tests/unit/v164_settings_decisions_test.py). Installed-build check on dev 522a48c5c (c104w02sr2, 4760e2994): rc2_p55_save_grants_test + v150_app_owners_access_test 24 passed.
Not walkable in the UI: Save lives in a built per-user MVP App (a build of hours; none exists). No App, job or asset created, so D-33 has nothing to delete. No new code change on this branch.
Not worked on: a live Save walk on a built per-user App; ledger row status edit (coordinator).
DONE 32288d39c
