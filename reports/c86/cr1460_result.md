# cr1460 result (REQ-1460)

REQ-1460 ALREADY-ON-DEV 6e18ce464 app/agent/tests/test_serverless_ci.py 46 passed, 0 failed (local, python 3.12, pytest)
- Fix commits on dev: d8ad570fa (pins + git index), e5c099510 (psycopg drop + one rerun on pytest signal death), 2b08de07b / 543e3ac7d / da6228346 (drop follows real imports and lazy imports, ignores mere mentions).
- Covering tests (fail-first, already on dev): test_a_pytest_signal_death_drops_the_files_that_mention_the_module_even_when_the_probe_passed, test_a_file_that_only_names_the_module_in_a_string_is_not_dropped, test_a_test_file_that_only_names_the_module_in_a_string_is_kept, test_init_git_indexes_an_extracted_snapshot_so_git_ls_files_works, test_a_failing_shard_exit_message_names_the_suite_and_the_first_failing_line.
- Not done here: no new serverless run (live "real pass/fail counts per shard" proof, 4 runs per profile, is NOT-WALKED in this session). No code change, no app/agent change, so no notebook regeneration.
- Created assets: none.
DONE 32edcbc4b
