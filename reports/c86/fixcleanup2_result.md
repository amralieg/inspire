(1) PASS 9929a0c8a installer _record_owned_app called right after _create_app success (inspire_setup.py); tests OwnedAppLedgerTest drive step_create_app_and_find_sp and read the ledger. Installer creates no jobs, so only the App name is recorded.
(2) PASS 9929a0c8a owned_cleanup.py now deletes schema, genie, dashboard, alert too (same exact-name refusal); MoreKinds test. Docstring matches.
(3) PASS 9929a0c8a ci.yml installer pytest step now collects app/scripts/live_walk/test. Line ~176 is the agent shard, unchanged.
Tests: on branch without source changes (tests only) both new tests FAIL (failures=1 each); with changes pass (6 owned_cleanup, 2 installer). noCompanyNames 9/9 pass; notebook cmp ok; bundle leaves no diff.
Assets created: none.
DONE 9929a0c8a
